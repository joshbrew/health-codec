"""One selected PLUX SDK instance,one native-call thread,bounded callback ring.
Stdin thread never invokes the non-thread-safe SDK. A native receive timeout
lets the owner service commands when the device has no messages to dispatch.
"""
import array
import datetime
import importlib.util
import os
from pathlib import Path
import queue
import sys
import threading

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "transports" / "process" / "python"))
sys.path.insert(0, str(Path(__file__).resolve().parent))
from health_wire import Typed, read, write
from replay import Replay
import controls

WIRE = os.fdopen(os.dup(sys.stdout.fileno()), "wb", buffering=0)
NULL = open(os.devnull, "w")
os.dup2(NULL.fileno(), sys.stdout.fileno())
sys.stdout = NULL
NATIVE_ATTEMPTED = False


class Failure(Exception):
    def __init__(self, code):
        self.code = code


def snapshot(v, depth=0, budget=None):
    budget = [8192, 8388608] if budget is None else budget
    budget[0] -= 1
    if depth > 8 or budget[0] < 0:
        raise Failure("capacity")
    if v is None or isinstance(v, (str, bool, int, float, bytes, bytearray)):
        if isinstance(v, (str, bytes, bytearray)) and len(v) > 65536:
            raise Failure("capacity")
        if isinstance(v, (str, bytes, bytearray)):
            budget[1] -= len(v.encode("utf-8")) if isinstance(v, str) else len(v)
            if budget[1] < 0:
                raise Failure("capacity")
        return v
    if isinstance(v, datetime.datetime):
        return {"year": v.year, "month": v.month, "day": v.day, "hour": v.hour, "minute": v.minute, "second": v.second, "microsecond": v.microsecond, "fold": v.fold, "utcOffsetSeconds": None if v.utcoffset() is None else v.utcoffset().total_seconds()}
    if isinstance(v, (tuple, list, dict)):
        if len(v) > 4096:
            raise Failure("capacity")
        return {k: snapshot(x, depth+1, budget) for k, x in v.items()} if isinstance(v, dict) else [snapshot(x, depth+1, budget) for x in v]
    fields = {"nativeType": type(v).__name__}
    for k in dir(v):
        if not k.startswith("_"):
            x = getattr(v, k)
            if not callable(x):
                if len(fields) >= 64 or k == "nativeType":
                    raise Failure("capacity")
                fields[k] = snapshot(x, depth+1, budget)
    return fields


def main():
    global NATIVE_ATTEMPTED
    cfg = read(sys.stdin.buffer)
    module = Path(cfg["modulePath"])
    if not module.is_file():
        raise Failure("backend-missing")
    cookie = os.add_dll_directory(str(module.parent)) if hasattr(os, "add_dll_directory") else None
    sys.path.insert(0, str(module.parent))
    spec = importlib.util.spec_from_file_location("plux", module)
    if spec is None or spec.loader is None:
        raise Failure("backend-missing")
    sdk = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(sdk)
    if sdk.version != cfg["expectedSdkVersion"]:
        raise Failure("backend-version")
    requests = queue.Queue(2)
    pending = threading.Event()
    peer_gone = threading.Event()
    limit, max_events = cfg["maxBufferedFrames"], cfg["maxBufferedEvents"]
    active, count, head, width, total = False, 0, 0, 0, 0
    samples, sequences, bounds, sources = None, None, [], []
    events = []
    event_budget = [8192, min(cfg["maxWireBytes"], 8388608)]
    failure = None
    device = None
    replay = None

    def receive():
        cmd = requests.get()
        if requests.empty():
            pending.clear()
        return cmd

    def reply(cmd, value, error=None):
        message = {"type": "reply", "id": cmd["id"]}
        message["value" if error is None else "error"] = value if error is None else error
        write(WIRE, message, cfg["maxWireBytes"])

    def reader():
        closing_requested = False
        try:
            while True:
                cmd = read(sys.stdin.buffer)
                if cmd is not None and cmd.get("operation") == "close":
                    closing_requested = True
                if cmd is None and not closing_requested:
                    peer_gone.set()
                requests.put_nowait(cmd)
                pending.set()
                if cmd is None:
                    return
        except Exception:
            peer_gone.set()
            try:
                requests.put_nowait(None)
            except queue.Full:
                pass
            pending.set()

    parent = sdk.MemoryDev if cfg["deviceClass"] == "MemoryDev" else sdk.SignalsDev

    class Device(parent):
        def onRawFrame(self, seq, data):
            nonlocal count, failure, total
            if replay is not None and replay.running:
                if peer_gone.is_set():
                    return replay.abandon()
                return replay.fail("schema")  # Never attribute real-time frames to stored replay.
            if failure:
                return True
            if type(seq) is not int or not 0 <= seq <= 18446744073709551615 or len(data) != width:
                failure = "schema"
                return True
            if count == limit:
                failure = "overflow"
                return True
            slot = (head+count) % limit
            sequences[slot] = seq
            for i, value in enumerate(data):
                if type(value) is not int or value < 0 or value > bounds[i]:
                    failure = "schema"
                    return True
                samples[slot*width+i] = value
            count += 1
            total += 1
            return pending.is_set()

        def onEvent(self, event):
            nonlocal failure
            if replay is not None and replay.running:
                if peer_gone.is_set():
                    return replay.abandon()
                return replay.event(event, live=True)
            if len(events) == max_events:
                failure = "overflow"
                return True
            value = snapshot(event, budget=event_budget)
            value["recognized"] = type(event).__name__ in ["DigInUpdate", "Disconnect", "Sync", "SchedChange", "SensorTrack", "CalibrationData", "FrameData", "DeviceState"]
            events.append(value)
            if type(event).__name__ == "Disconnect":
                failure = "disconnected"
                return True
            return pending.is_set()

        def onTimeout(self):
            if replay is not None and replay.running:
                if peer_gone.is_set():
                    return replay.abandon()
                return False  # A pending read is credit,not an interrupt request.
            return pending.is_set()

        def onSessionRawFrame(self, seq, data):
            if replay is None:
                raise Failure("schema")
            if peer_gone.is_set():
                return replay.abandon()
            return replay.frame(seq, data)

        def onSessionEvent(self, event):
            if replay is None:
                raise Failure("schema")
            if peer_gone.is_set():
                return replay.abandon()
            return replay.event(event)

    try:
        NATIVE_ATTEMPTED = True
        device = Device(cfg["path"])
        properties = snapshot(device.getProperties())
        expected = cfg.get("expected") or {}
        if any(properties.get(k) != v for k, v in expected.items()):
            raise Failure("ownership")
        device.setTimeout(cfg["receiveTimeoutMs"])
        write(WIRE, {"type": "ready", "backend": {"kind": "plux-python", "version": sdk.version, "pythonVersion": sys.version.split()[0]}, "properties": properties})
        reader_thread = threading.Thread(target=reader, daemon=True)
        reader_thread.start()
        while True:
            if failure:
                raise Failure(failure)
            if active and requests.empty():
                device.loop()
                continue
            cmd = receive()
            if cmd is None:
                break
            if cmd["operation"] == "takeReplay":
                if replay is None:
                    reply(cmd, None, "unsupported")
                    continue
                cmd = replay.run(cmd)
                if replay.input_ended:
                    break
                if cmd is None:
                    continue
            op, result = cmd["operation"], None
            if op == "close":
                stop_returned = False
                if active:
                    device.stop()
                    active = False
                    stop_returned = True
                device.close()
                device = None
                if replay is not None and not replay.ended:
                    replay.cancelled = True
                write(WIRE, {"type": "reply", "id": cmd["id"], "value": {"stopReturned": stop_returned, "closeReturned": True, "internalRecordingStopped": False,
                            "replayReturned": replay is not None and replay.started and replay.ended, "replayCancelled": replay is not None and replay.cancelled}})
                reader_thread.join(.2)
                return
            if op == "start":
                if active or count or events or (replay is not None and not replay.ended):
                    write(WIRE, {"type": "reply", "id": cmd["id"], "error": "busy"})
                    continue
                replay = None
                sources = cmd["acquisition"]["sources"]
                configured, bounds = [], []
                for s in sources:
                    x = sdk.Source()
                    for k in ["port", "freqDivisor", "nBits", "chMask"]:
                        setattr(x, k, s[k])
                    configured.append(x)
                    bounds.extend([(1 << s["nBits"])-1] * s["chMask"].bit_count())
                width = len(bounds)
                samples = array.array("H", [0]) * (limit*width)
                sequences = array.array("Q", [0]) * limit
                head, total = 0, 0
                device.start(cmd["acquisition"]["baseFreq"], configured)
                active = True
                if device.getNumChannels() != width:
                    raise Failure("schema")
                result = {"started": True, "channelCount": width}
            elif op == "stop":
                stop_returned = False
                if active:
                    device.stop()
                    active = False
                    stop_returned = True
                if replay is not None and not replay.ended:
                    replay.ended = True
                    replay.cancelled = True
                result = {"stopReturned": stop_returned, "bufferedFrames": count, "internalRecordingStopped": False,
                          "replayEnded": replay is not None and replay.ended, "replayCancelled": replay is not None and replay.cancelled}
            elif op == "startReplay":
                if cfg["deviceClass"] != "MemoryDev":
                    reply(cmd, None, "unsupported")
                    continue
                if active or count or events or (replay is not None and not replay.ended):
                    reply(cmd, None, "busy")
                    continue
                expected = cmd["session"]
                matches = [s for s in device.getSessions() if snapshot(s.startTime) == expected["startTime"]]
                if len(matches) != 1:
                    reply(cmd, None, "ownership")
                    continue
                selected = matches[0]
                actual = {"startTime": snapshot(selected.startTime), "nFrames": selected.nFrames, "baseFreq": selected.baseFreq,
                          "sources": [{k: getattr(s, k) for k in ["port", "freqDivisor", "nBits", "chMask"]} for s in selected.sources]}
                if actual != expected:
                    reply(cmd, None, "ownership")
                    continue
                # A drained live ring need not remain allocated beside the replay buffer.
                samples, sequences, bounds, sources, width, head, total = None, None, [], [], 0, 0, 0
                replay = Replay(device, selected, cmd["initialFrame"], cmd["columns"], cfg, snapshot, Failure, receive, reply)
                result = {"session": replay.metadata, "prepared": True}
            elif op == "take":
                n = min(count, cmd["maxFrames"])
                end = min(head+n, limit)
                tail = max(0, head+n-limit)
                values = samples[head*width:end*width] + samples[:tail*width] if samples is not None else array.array("H")
                seq = sequences[head:end] + sequences[:tail] if sequences is not None else array.array("Q")
                if sys.byteorder != "little":
                    values.byteswap()
                    seq.byteswap()
                head = (head+n) % limit
                count -= n
                result = {"frameCount": n, "channelCount": width, "samples": Typed("u16", values.tobytes()), "sequences": Typed("u64", seq.tobytes()), "events": events[:], "bufferedFrames": count, "totalReceivedFrames": total, "active": active}
                events.clear()
                event_budget[:] = [8192, min(cfg["maxWireBytes"], 8388608)]
            elif op in controls.OPERATIONS:
                try:
                    result = controls.execute(op, cmd.get("request"), device, sdk, cfg["deviceClass"], active, count+len(events), replay, snapshot, Failure)
                except Failure as error:
                    if error.code in ["busy", "unsupported", "ownership"]:
                        reply(cmd, None, error.code)
                        continue
                    raise
            elif op in ["getProperties", "getSensors", "getBattery", "getNumChannels", "getTime", "getSchedules", "getSessions", "getMemoryUsed"]:
                if op in ["getSessions", "getMemoryUsed"] and active:
                    raise Failure("busy")
                if op in ["getTime", "getSchedules", "getSessions", "getMemoryUsed"] and cfg["deviceClass"] != "MemoryDev":
                    raise Failure("unsupported")
                result = snapshot(getattr(device, op)())
            else:
                raise Failure("unsupported")
            write(WIRE, {"type": "reply", "id": cmd["id"], "value": result}, cfg["maxWireBytes"])
    finally:
        if device is not None:
            try:
                if active:
                    device.stop()
            finally:
                device.close()


try:
    main()
except Exception as error:
    try:
        write(WIRE, {"type": "failed", "code": error.code if isinstance(error, Failure) else "capacity" if isinstance(error, ValueError) and str(error) == "capacity" else "backend", "nativeAttempted": NATIVE_ATTEMPTED})
    except Exception:
        pass
