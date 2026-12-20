"""Independent SDK-shaped test double. Not physical acquisition or vendor code."""
import datetime
import threading
import time

version = "1.10"


class Source:
    def __init__(self):
        self.port, self.freqDivisor, self.nBits, self.chMask = 0, 1, 16, 1


class Sensor:
    def __init__(self):
        self.clas, self.color, self.type, self.serialNum = 9, 2, 1, 4294967295
        self.uid, self.hwVersion = "synthetic-sensor", 257
        self.productionTime = datetime.datetime(2020, 1, 2, 3, 4, 5, 123456)
        self.characteristics = {"futureInteger": 9223372036854775807}
        self.measurCalib = b"\x00\xff"


class Clock:
    source, value = 1, 9007199254740997


class DigInUpdate:
    channel, state = 0, True
    timestamp = Clock()


class CalibrationData:
    data = b"\x01\x02"


class Disconnect:
    reason = 2


class SignalsDev:
    def __init__(self, path):
        self.owner = threading.get_ident()
        self.path, self.active, self.seq = path, False, 0
        self.control_calls = []
        self.mode = int(path[-2:], 16)
        if self.mode == 0x13:
            time.sleep(60)

    def check(self):
        assert threading.get_ident() == self.owner, "SDK called concurrently/on wrong thread"

    def getProperties(self):
        self.check()
        return {"path": self.path, "description": "synthetic PLUX", "uid": "fixture-uid", "fwVersion": 0x0307, "hwVersion": 0x0101, "productID": 0x0102,
                "replayCalls": getattr(self, "replay_calls", 0), "replayedFrames": getattr(self, "replayed_frames", 0), "controlCalls": self.control_calls}

    def setTimeout(self, ms):
        self.check()
        self.timeout = ms

    def getSensors(self):
        self.check()
        return {3: Sensor(), 9: Sensor()}

    def getBattery(self):
        self.check()
        if self.mode == 0x19:
            time.sleep(60)
        return -1.0

    def getNumChannels(self):
        self.check()
        return sum(s.chMask.bit_count() for s in self.sources) if self.active else 0

    def start(self, freq, sources):
        self.check()
        assert not self.active
        self.sources, self.active, self.seq = sources, True, 0

    def loop(self):
        self.check()
        while True:
            if self.mode == 0x15:
                time.sleep(self.timeout / 1000)
                if self.onTimeout():
                    return
                continue
            if self.mode == 0x16:
                if self.onEvent(Disconnect()):
                    return
            seq = [0, 1, 2, 6, 6, 1][self.seq % 6] if self.mode == 0x11 else self.seq
            data = []
            for source in self.sources:
                for channel in range(8):
                    if source.chMask & (1 << channel):
                        tick = seq - seq % source.freqDivisor
                        data.append((tick * 257 + source.port + channel) % (1 << source.nBits))
            if self.seq == 2:
                if self.onEvent(DigInUpdate()):
                    return
                if self.onEvent(CalibrationData()):
                    return
            if self.mode == 0x14:
                data.append(0)
            if self.mode == 0x18:
                data[0] = 256
            self.seq += 1
            if self.onRawFrame(seq, tuple(data)):
                return
            if self.mode != 0x12:
                time.sleep(.001)

    def stop(self):
        self.check()
        assert not getattr(self, "replaying", False), "SDK stop called inside replay callback"
        self.active = False

    def close(self):
        self.check()
        assert not getattr(self, "replaying", False), "SDK close called inside replay callback"
        if self.mode == 0xa4 and getattr(self,"reset_called",False):
            time.sleep(60)
        self.active = False

    def setDOut(self, state):
        self.check()
        assert not getattr(self, "replaying", False)
        assert type(state) is bool
        if self.mode == 0xa2:
            time.sleep(60)
        self.control_calls.append({"method":"setDOut","value":state})

    def reset(self):
        self.check()
        assert not self.active and not getattr(self,"replaying",False)
        self.control_calls.append({"method":"reset"})
        self.reset_called = True


class SessionSource(Source):
    def __init__(self):
        super().__init__()
        self.port = 3
        self.properties = {"nativeUnit": "adc-count"}
        self.sensor = Sensor()


class Session:
    startTime = datetime.datetime(2026, 10, 25, 10, 11, 12, 123456)
    schedStartTime = startTime
    nFrames, baseFreq, text, sources, properties = 9007199254740997, 1000, "fixture-session", [SessionSource()], {"source": "synthetic"}


class Schedule:
    def __init__(self):
        self.startTime,self.duration,self.baseFreq = 1,0,1000.0
        self.sources,self.nSessions,self.repeatPeriod,self.text = [],1,0,""


class ScheduleEx:
    startTime = datetime.datetime(2026, 10, 25)
    duration, baseFreq, sources, nSessions, repeatPeriod, text, running = 10, 1000, [], 1, 0, "fixture", False


class MemoryDev(SignalsDev):
    def getTime(self):
        self.check()
        return getattr(self,"clock_value",datetime.datetime(2026, 10, 25, 1, 2, 3, 456789))

    def getSchedules(self):
        self.check()
        if not hasattr(self,"schedule_list"):
            self.schedule_list = [] if self.mode >= 0xa0 else [ScheduleEx()]
            if self.mode == 0xa1:
                schedule = ScheduleEx()
                schedule.running = True
                self.schedule_list.append(schedule)
            if self.mode == 0xa6:
                self.schedule_list = [ScheduleEx(),ScheduleEx()]
        return tuple(self.schedule_list)

    def setTime(self, value):
        self.check()
        assert not self.active and not getattr(self,"replaying",False)
        assert value.tzinfo is None and value.fold == 0
        self.clock_value = value
        self.control_calls.append({"method":"setTime","value":value})

    def addSchedule(self, schedule):
        self.check()
        assert not self.active and not getattr(self,"replaying",False)
        assert len(self.getSchedules()) < 1, "synthetic SDK single-schedule capacity"
        assert schedule.nSessions == 1 and schedule.repeatPeriod == 0
        schedule.running = False
        self.schedule_list.append(schedule)
        self.control_calls.append({"method":"addSchedule","value":schedule})
        if self.mode == 0xa3:
            raise RuntimeError("sensitive SDK exception after possible commit")

    def deleteSchedule(self, start_time):
        self.check()
        assert not self.active and not getattr(self,"replaying",False)
        assert any(s.startTime is start_time for s in self.getSchedules())
        self.schedule_list = [s for s in self.schedule_list if s.startTime is not start_time]
        self.control_calls.append({"method":"deleteSchedule","value":start_time})

    def deleteAllSchedules(self):
        self.check()
        assert not self.active and not getattr(self,"replaying",False)
        self.schedule_list = []
        self.control_calls.append({"method":"deleteAllSchedules"})

    def deleteAllSessions(self):
        self.check()
        assert not self.active and not getattr(self,"replaying",False)
        self.sessions_deleted = True
        self.control_calls.append({"method":"deleteAllSessions"})

    def stopSessionAcq(self):
        self.check()
        assert not getattr(self,"replaying",False)
        for schedule in self.getSchedules():
            schedule.running = False
        self.control_calls.append({"method":"stopSessionAcq"})

    def getSessions(self):
        self.check()
        assert not self.active
        if getattr(self,"sessions_deleted",False):
            return ()
        s = Session()
        if self.mode >= 0x80:
            s.nFrames = 0 if self.mode in [0x83, 0x88] else 17
            a, b = SessionSource(), SessionSource()
            a.freqDivisor = 2
            b.port, b.chMask = 9, 3
            s.sources = [a, b]
            self.header_reads = getattr(self, "header_reads", 0)+1
            if self.mode == 0x87 and self.header_reads > 1:
                s.nFrames += 1
            if self.mode == 0x86:
                return (s, s)
        return (s,)

    def getMemoryUsed(self):
        self.check()
        assert not self.active
        return 123

    def replaySession(self, start_time, initial_frame=0):
        self.check()
        assert not self.active
        assert start_time == Session.startTime
        self.replay_calls = getattr(self, "replay_calls", 0)+1
        self.replayed_frames = 0
        self.replaying = True
        try:
            if self.mode == 0x82:
                time.sleep(60)
            if self.mode == 0x83:
                for _ in range(2):
                    if self.onSessionEvent(DigInUpdate()):
                        return
            if self.mode in [0x83, 0x88]:
                return
            for seq in range(initial_frame, 17):
                # Receive timeout callbacks must not mistake read credit for cancellation.
                if self.onTimeout():
                    return
                if seq == initial_frame and self.onEvent(CalibrationData()):
                    return
                if self.mode == 0x89 and self.onEvent(Disconnect()):
                    return
                if self.mode == 0x8c:
                    payload = CalibrationData()
                    payload.data = "x"*3000
                    if self.onSessionEvent(payload):
                        return
                for _ in range(7 if self.mode == 0x81 else 1):
                    event = DigInUpdate()
                    event.timestamp = Clock()
                    event.timestamp.source, event.timestamp.value = 2, seq
                    if self.onSessionEvent(event):
                        return
                values = ((seq-seq%2)*257+3, seq*257+9, seq*257+10)
                if self.mode == 0x84:
                    values = (1,)
                if self.mode == 0x85:
                    if self.onRawFrame(seq, values):
                        return
                self.replayed_frames += 1
                if self.onSessionRawFrame(seq, values):
                    return
        finally:
            if self.mode == 0x8b:
                time.sleep(60)  # Native loop failing to return after callback cancellation.
            self.replaying = False
