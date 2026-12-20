"""Audited native controls;called only by the bridge's SDK owner thread."""
import datetime

OPERATIONS = {"setDOut", "setTime", "addSchedule", "deleteSchedule", "deleteAllSchedules", "deleteAllSessions", "stopSessionAcq", "reset"}
MEMORY = OPERATIONS-{"setDOut", "reset"}
IDLE = OPERATIONS-{"setDOut", "stopSessionAcq"}


def native_time(value):
    if value == 1:
        return 1
    return datetime.datetime(**{k: value[k] for k in ["year", "month", "day", "hour", "minute", "second", "microsecond", "fold"]})


def execute(operation, request, device, sdk, device_class, active, buffered, replay, snapshot, failure):
    if operation in MEMORY and device_class != "MemoryDev":
        raise failure("unsupported")
    if replay is not None and not replay.ended:
        raise failure("busy")
    if operation in IDLE and (active or buffered):
        raise failure("busy")
    schedules = None
    if device_class == "MemoryDev" and operation in IDLE:
        schedules = device.getSchedules()
        if any(s.running for s in schedules):
            raise failure("busy")
    argument = request
    if operation == "setDOut":
        argument = request["state"]
    elif operation == "setTime":
        argument = native_time(request)
    elif operation == "addSchedule":
        argument = sdk.Schedule()
        argument.startTime = native_time(request["startTime"])
        argument.duration = request["duration"]
        argument.baseFreq = request["baseFreq"]
        sources = []
        for item in request["sources"]:
            source = sdk.Source()
            for name in ["port", "freqDivisor", "nBits", "chMask"]:
                setattr(source, name, item[name])
            sources.append(source)
        argument.sources = sources
        argument.text = request["text"]
        argument.nSessions = 1
        argument.repeatPeriod = 0
    elif operation == "deleteSchedule":
        matches = [s for s in schedules if snapshot(s.startTime) == request]
        if len(matches) != 1:
            raise failure("ownership")
        argument = matches[0].startTime
    call = getattr(device, operation)
    native_result = call(argument) if operation in ["setDOut", "setTime", "addSchedule", "deleteSchedule"] else call()
    # A successful return is evidence of the SDK call,not physical/readback verification.
    echo = snapshot(argument) if operation in ["setTime", "addSchedule", "deleteSchedule"] else request
    return {"operation": operation, "sdkReturned": True, "request": echo, "nativeResult": snapshot(native_result)}
