"""Independent LabChart8 read-only COM boundary. One STA owns every COM reference/call.
Only the stdin reader thread touches the pipe. No document/app creation,macro,output,
sampling,save,selection or source close call. Uses the existing canonical wire v1.
"""
import array
import gc
import importlib.metadata
import math
import ntpath
import os
from pathlib import Path
import queue
import sys
import threading

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "transports" / "process" / "python"))
from health_wire import Typed, read, write


class Failure(Exception):
    def __init__(self, code, hresult=None):
        self.code, self.hresult = code, hresult


def integer(v, low=0, high=2147483647):
    if type(v) is not int or not low <= v <= high:
        raise Failure("input")
    return v


def text(v, empty=False):
    if not isinstance(v, str) or len(v) > 4096 or (not empty and not v) or any(ord(c) < 32 for c in v):
        raise Failure("format")
    return v


def normalized(v):
    return ntpath.normcase(ntpath.normpath(v))


class Session:
    def __init__(self, options, client, com):
        self.o, self.client, self.com = options, client, com
        self.app = self.doc = self.sink = None
        self.events, self.event_bytes, self.sequence = [], 0, 0
        self.fatal = None
        self.closed = False
        self.channels = options["channels"]
        if not isinstance(self.channels, list) or not 1 <= len(self.channels) <= 64 or len(set(self.channels)) != len(self.channels):
            raise Failure("input")
        for c in self.channels:
            integer(c, 1, 1024)
        self.record = integer(options["recordNumber"], 1)
        self.cursor = integer(options["startTick"], 1)
        self.page = integer(options["ticksPerRead"], 1, 4096)
        self.maximum = integer(options["maxValues"], 1, 16384)
        if len(self.channels) * self.page > self.maximum or options["mode"] not in ("record-snapshot", "follow-record") or type(options["events"]) is not bool:
            raise Failure("input")
        path = text(options["documentFullName"])
        if not ntpath.isabs(path):
            raise Failure("input")
        self.path = normalized(path)
        self.app = client.GetActiveObject("ADIChart.Application")
        self.doc = self.app.ActiveDocument
        document = self.inspect()
        if self.record > document["NumberOfRecords"] or max(self.channels) > document["NumberOfChannels"]:
            raise Failure("input")
        self.snapshot_length = self.length(self.record)
        self.last_length = self.snapshot_length
        if options["events"]:
            owner = self
            class Handler:
                def OnStartSampling(self, *args): owner.event("OnStartSampling", args)
                def OnStartSamplingBlock(self, *args): owner.event("OnStartSamplingBlock", args)
                def OnNewSamples(self, *args): owner.event("OnNewSamples", args)
                def OnFinishSamplingBlock(self, *args): owner.event("OnFinishSamplingBlock", args)
                def OnFinishSampling(self, *args): owner.event("OnFinishSampling", args)
                def OnSelectionChange(self, *args): owner.event("OnSelectionChange", args)
                def OnCommentAdded(self, *args): owner.event("OnCommentAdded", args)
            self.sink = client.WithEvents(self.doc, Handler)

    def inspect(self):
        full = text(self.doc.FullName)
        if normalized(full) != self.path:
            raise Failure("ownership")
        result = {"FullName": full, "Name": text(self.doc.Name, True), "NumberOfChannels": integer(self.doc.NumberOfChannels, 0, 1024), "NumberOfRecords": integer(self.doc.NumberOfRecords), "IsSampling": self.doc.IsSampling}
        if type(result["IsSampling"]) is not bool:
            raise Failure("format")
        if self.record > result["NumberOfRecords"]:
            raise Failure("format")
        return result

    def length(self, record):
        integer(record, 1)
        return integer(self.doc.GetRecordLength(record))

    def seconds(self, record_index):
        integer(record_index)
        value = self.doc.GetRecordSecsPerTick(record_index)
        if type(value) not in (float, int) or not math.isfinite(value) or value <= 0:
            raise Failure("format")
        return value

    def channel(self, request, verified_document=None, available_length=None):
        channel = integer(request["channelNumber"], 1, 1024)
        record = integer(request["recordNumber"], 1)
        start = integer(request["startTick"], 1)
        count = integer(request["tickCount"], 1, 4096)
        document = self.inspect() if verified_document is None else verified_document
        length = self.length(record) if available_length is None else available_length
        if channel > document["NumberOfChannels"] or record > document["NumberOfRecords"] or start + count - 1 > length:
            raise Failure("input")
        returned = self.doc.GetChannelData(0, channel, record, start, count)
        if not isinstance(returned, (tuple, list)) or len(returned) > self.maximum:
            raise Failure("format")
        result = list(returned)
        if any(type(v) not in (int, float) or type(v) is int and abs(v) > 9007199254740991 for v in result):
            raise Failure("format")
        if verified_document is None: self.inspect()
        return {"request": {"dataType": 0, "channelNumber": channel, "recordNumber": record, "startTick": start, "tickCount": count}, "result": result}

    def pull(self):
        before = self.inspect()
        length = self.length(self.record)
        if length < self.last_length:
            raise Failure("format")
        self.last_length = length
        end = min(length, self.snapshot_length) if self.o["mode"] == "record-snapshot" else length
        if self.cursor > end:
            return {"kind": "end"} if self.o["mode"] == "record-snapshot" else None
        count = min(self.page, end - self.cursor + 1)
        seconds = self.seconds(self.record - 1)
        channels, total = [], 0
        for c in self.channels:
            native = self.channel({"channelNumber": c, "recordNumber": self.record, "startTick": self.cursor, "tickCount": count}, before, length)
            total += len(native["result"])
            if total > self.maximum:
                raise Failure("capacity")
            values = array.array("d", native["result"])
            if sys.byteorder != "little": values.byteswap()
            channels.append({"channelNumber": c, "values": Typed("f64", values.tobytes()), "raw": native})
        after = self.inspect()
        if self.length(self.record) < length or after["NumberOfChannels"] != before["NumberOfChannels"] or after["NumberOfRecords"] < before["NumberOfRecords"]:
            raise Failure("format")
        out = {"kind": "waveform", "source": self.o["source"], "documentBefore": before, "documentAfter": after, "recordNumber": self.record, "startTick": self.cursor, "tickCount": count, "secondsPerTick": seconds, "mode": self.o["mode"], "done": self.o["mode"] == "record-snapshot" and self.cursor + count > end, "channels": channels}
        self.cursor += count
        return out

    def event(self, name, args):
        if self.fatal or self.closed: return
        try:
            if len(args) > 8:
                raise Failure("format")
            copied = []
            size = 64
            for v in args:
                if type(v) not in (str, int, float, bool, type(None)):
                    raise Failure("format")
                if isinstance(v, str):
                    if len(v) > 4096: raise Failure("capacity")
                    size += len(v.encode("utf-8", errors="surrogatepass"))
                else: size += 16
                copied.append(v)
            if len(self.events) >= self.o["maxBufferedEvents"] or self.event_bytes + size > self.o["maxEventBytes"]:
                raise Failure("capacity")
            self.sequence += 1
            self.events.append({"name": name, "sequence": self.sequence, "args": copied})
            self.event_bytes += size
        except Failure as e:
            self.fatal = e

    def take_events(self):
        out = {"kind": "events", "source": self.o["source"], "enabled": self.o["events"], "events": self.events}
        self.events = []
        self.event_bytes = 0
        return out

    def close(self):
        self.closed = True
        unsubscribed = self.sink is None
        if self.sink is not None:
            self.sink.close()
            unsubscribed = True
        self.sink = self.doc = self.app = None
        self.events = []
        gc.collect()
        return {"eventSinkClosed": unsubscribed, "applicationClosed": False, "acquisitionStopped": False}


def main():
    # Preserve an exclusive binary output descriptor;discard incidental backend printing.
    wire = os.fdopen(os.dup(sys.stdout.fileno()), "wb", buffering=0)
    null = open(os.devnull, "w")
    os.dup2(null.fileno(), sys.stdout.fileno())
    sys.stdout = null
    # A daemon must never hold CPython's buffered-stdin lock during finalization.
    pipe = os.fdopen(os.dup(sys.stdin.fileno()), "rb", buffering=0)
    session = None
    com = None
    initialized = False
    request_id = 0
    try:
        initial = read(pipe, 65536)
        if not initial or initial.get("method") != "init": raise Failure("input")
        request_id = integer(initial["id"], 1)
        if sys.platform != "win32": raise Failure("unsupported")
        if not (3, 10) <= sys.version_info[:2] < (3, 16): raise Failure("backend-version")
        try:
            version = importlib.metadata.version("pywin32")
            if version != "312": raise Failure("backend-version")
            import pythoncom as com
            import win32com.client as client
        except (ImportError, importlib.metadata.PackageNotFoundError):
            raise Failure("backend-missing")
        com.CoInitializeEx(com.COINIT_APARTMENTTHREADED)
        initialized = True
        session = Session(initial["options"], client, com)
        write(wire, {"id": request_id, "value": {"document": session.inspect(), "snapshotTicks": session.snapshot_length, "pywin32Version": version, "pythonVersion": list(sys.version_info[:3]), "events": session.o["events"]}})
        commands = queue.Queue(maxsize=1)
        reader_failure = []
        def stdin_reader():
            try:
                while True:
                    command = read(pipe, 65536)
                    commands.put(command)
                    if command is None or command.get("method") == "close": return
            except Exception:
                reader_failure.append(Failure("format"))
                try: commands.put_nowait(None)
                except queue.Full: pass
        threading.Thread(target=stdin_reader, daemon=True).start()
        while True:
            if session.o["events"]: com.PumpWaitingMessages()
            if session.fatal: raise session.fatal
            if reader_failure: raise reader_failure[0]
            try: command = commands.get(timeout=0.025) if session.o["events"] else commands.get()
            except queue.Empty: continue
            if command is None: break
            request_id = integer(command["id"], 1)
            method = command.get("method")
            args = command.get("args", {})
            if method == "close":
                write(wire, {"id": request_id, "value": session.close()})
                session = None
                break
            if method not in ("inspect", "read", "range"): session.inspect()
            if method == "inspect": value = session.inspect()
            elif method == "read": value = session.pull()
            elif method == "events": value = session.take_events()
            elif method == "length": value = session.length(args["recordNumber"])
            elif method == "seconds": value = session.seconds(args["recordIndex"])
            elif method == "range": value = session.channel(args)
            else: raise Failure("unsupported")
            if session.fatal: raise session.fatal
            write(wire, {"id": request_id, "value": value})
    except Exception as e:
        hresult = getattr(e, "hresult", None)
        code = e.code if isinstance(e, Failure) else "backend-missing" if hresult in (-2147221005, -2147221021, -2147221164) else "backend"
        try: write(wire, {"type": "failed", "error": {"code": code, **({"hresult": hresult} if type(hresult) is int else {})}})
        except Exception: pass
    finally:
        if session is not None:
            try: session.close()
            except Exception: pass
        if initialized:
            try: com.CoUninitialize()
            except Exception: pass


if __name__ == "__main__": main()
