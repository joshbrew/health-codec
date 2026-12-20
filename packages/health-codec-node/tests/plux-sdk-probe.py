"""Explicit,non-acquiring vendor declaration probe. Never constructs/scans a device."""
import importlib.util
import json
import os
from pathlib import Path
import sys

module = Path(sys.argv[1]).resolve(strict=True)
cookie = os.add_dll_directory(str(module.parent)) if hasattr(os, "add_dll_directory") else None
sys.path.insert(0, str(module.parent))
spec = importlib.util.spec_from_file_location("plux", module)
sdk = importlib.util.module_from_spec(spec)
spec.loader.exec_module(sdk)
assert sdk.version == "1.10"
methods = {
    "SignalsDev": ["start", "stop", "close", "loop", "setTimeout", "getProperties", "getSensors", "getBattery", "getNumChannels", "setDOut", "reset"],
    "MemoryDev": ["getTime", "getSchedules", "getSessions", "getMemoryUsed", "replaySession", "onSessionRawFrame", "onSessionEvent", "setTime", "addSchedule", "deleteSchedule", "deleteAllSchedules", "deleteAllSessions", "stopSessionAcq"],
}
for name, names in methods.items():
    for method in names:
        assert callable(getattr(getattr(sdk, name), method))
for name, fields in {
    "Source": ["port", "freqDivisor", "nBits", "chMask"],
    "Sensor": ["clas", "color", "type", "serialNum", "uid", "hwVersion", "productionTime", "characteristics", "measurCalib"],
    "Session": ["startTime", "schedStartTime", "nFrames", "baseFreq", "sources", "text", "properties"],
    "SessionSource": ["port", "freqDivisor", "nBits", "chMask", "properties", "sensor"],
    "ScheduleEx": ["startTime", "duration", "baseFreq", "sources", "nSessions", "repeatPeriod", "text", "running"],
}.items():
    for field in fields:
        assert hasattr(getattr(sdk, name), field), (name, field)
for name in ["Clock", "DigInUpdate", "Disconnect", "Sync", "SchedChange", "SensorTrack", "CalibrationData", "FrameData", "DeviceState"]:
    assert hasattr(sdk.Event, name)
schedule=sdk.Schedule()
assert schedule.nSessions == 1 and schedule.repeatPeriod == 0
schedule.startTime=1
schedule.baseFreq=0.125
schedule.text="fixture ✓"
assert schedule.baseFreq==0.125 and schedule.text=="fixture ✓"
print(json.dumps({"sdkVersion": sdk.version, "pythonVersion": sys.version.split()[0], "declaredMethods": methods, "scheduleDefaults":{"nSessions":schedule.nSessions,"repeatPeriod":schedule.repeatPeriod}, "inertFractionalRateRoundTrip":schedule.baseFreq,"deviceConstructed": False, "discoveryPerformed": False, "acquisitionPerformed": False,"hardwareControlPerformed":False}))
