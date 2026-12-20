"""Demand-driven stored replay. Callback credit waits never invoke SDK methods.

One replaySession call stays open across batches. Only the outer owner calls it;
no restart-at-guessed-cursor or interrupt race is needed between consumers.
"""
import array
import sys
from health_wire import Typed


class Replay:
    def __init__(self, device, session, initial_frame, columns, cfg, snapshot, failure, receive, reply):
        self.device, self.session, self.initial_frame = device, session, initial_frame
        self.metadata = snapshot(session)
        self.width = len(columns)
        self.bounds = [(1 << c["nBits"])-1 for c in columns]
        self.samples = array.array("H", [0]) * (cfg["maxBufferedFrames"]*self.width)
        self.sequences = array.array("Q", [0]) * cfg["maxBufferedFrames"]
        self.max_events = cfg["maxBufferedEvents"]
        self.event_bytes = min(cfg["maxWireBytes"], 8388608)
        self.event_budget = [8192, self.event_bytes]
        self.snapshot, self.failure, self.receive, self.reply = snapshot, failure, receive, reply
        self.events, self.live_events = [], []
        self.count, self.total = 0, 0
        self.request, self.control = None, None
        self.ended, self.cancelled, self.running, self.started = False, False, False, False
        self.error = None
        self.input_ended = False

    def fail(self, code):
        self.error = code
        return True

    def abandon(self):
        self.input_ended, self.cancelled, self.request = True, True, None
        return True

    def batch(self, ended):
        samples = self.samples[:self.count*self.width]
        sequences = self.sequences[:self.count]
        if sys.byteorder != "little":
            samples.byteswap()
            sequences.byteswap()
        result = {"frameCount": self.count, "channelCount": self.width,
                  "samples": Typed("u16", samples.tobytes()), "sequences": Typed("u64", sequences.tobytes()),
                  "events": self.events[:], "liveEvents": self.live_events[:],
                  "bufferedFrames": 0, "totalReceivedFrames": self.total, "active": False,
                  "replay": {"startTime": self.metadata["startTime"], "initialFrame": self.initial_frame, "ended": ended, "cancelled": self.cancelled}}
        self.count = 0
        self.events.clear()
        self.live_events.clear()
        self.event_budget[:] = [8192, self.event_bytes]
        return result

    def credit(self):
        while True:
            cmd = self.receive()
            if cmd is None:
                return self.abandon()
            if cmd["operation"] in ["close", "stop"]:
                self.control, self.cancelled = cmd, True
                return True
            if cmd["operation"] == "takeReplay":
                self.request = cmd
                return False
            self.reply(cmd, None, "busy")

    def flush(self):
        if self.request is None:
            raise self.failure("schema")
        self.reply(self.request, self.batch(False))
        self.request = None
        return self.credit()

    def frame(self, seq, data):
        if not self.running or self.request is None:
            return self.fail("schema")
        if type(seq) is not int or not 0 <= seq <= 18446744073709551615 or len(data) != self.width:
            return self.fail("schema")
        self.sequences[self.count] = seq
        for i, value in enumerate(data):
            if type(value) is not int or not 0 <= value <= self.bounds[i]:
                return self.fail("schema")
            self.samples[self.count*self.width+i] = value
        self.count += 1
        self.total += 1
        return self.flush() if self.count >= self.request["maxFrames"] else False

    def event(self, event, live=False):
        try:
            value = self.snapshot(event, budget=self.event_budget)
        except Exception as error:
            return self.fail(getattr(error, "code", "backend"))
        value["recognized"] = type(event).__name__ in ["DigInUpdate", "Disconnect", "Sync", "SchedChange", "SensorTrack", "CalibrationData", "FrameData", "DeviceState"]
        if live and type(event).__name__ == "Disconnect":
            return self.fail("disconnected")
        (self.live_events if live else self.events).append(value)
        return self.flush() if len(self.events)+len(self.live_events) >= self.max_events else False

    def run(self, request):
        if self.ended:
            self.reply(request, self.batch(True))
            return None
        self.request, self.running, self.started = request, True, True
        try:
            # Native call is made only here,outside every callback,on the owner thread.
            self.device.replaySession(self.session.startTime, self.initial_frame)
        finally:
            self.running = False
        if self.error:
            raise self.failure(self.error)
        self.ended = True
        if self.request is not None:
            self.reply(self.request, self.batch(True))
            self.request = None
        return self.control
