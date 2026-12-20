"""Finite owned scalar options / recording / playback tools;no arbitrary SDK dispatcher."""
import math
from datetime import timedelta


class Rejected(Exception):
    def __init__(self, code): self.code = code


def duration_us(playback):
    value = playback.get_duration()
    # Pinned pybind chrono caster exposes timedelta (microsecond resolution).
    return (value.days * 86400 + value.seconds) * 1000000 + value.microseconds


def playback_status(session, enumeration):
    p = session.playback
    return {'status': enumeration(p.current_status()), 'positionNs': p.get_position(),
            'durationUs': duration_us(p), 'realTime': p.is_real_time()}


def control(session, method, value, Failure, enumeration, text):
    if session.fatal: raise Failure(session.fatal)
    if type(value) is not dict: raise Rejected('input')
    if method in ('playbackStatus', 'playbackPause', 'playbackResume'):
        if value: raise Rejected('input')
        if session.playback is None: raise Rejected('unsupported')
        if method == 'playbackPause': session.playback.pause()
        elif method == 'playbackResume': session.playback.resume()
        return playback_status(session, enumeration)
    if method in ('recordingPause', 'recordingResume'):
        if value: raise Rejected('input')
        if session.recorder is None: raise Rejected('unsupported')
        paused = method == 'recordingPause'
        if paused: session.recorder.pause()
        else: session.recorder.resume()
        return {'paused': paused}
    if method not in ('listOptions', 'getOption', 'setOption'): raise Rejected('input')
    expected = {'sensorIndex','offset','limit'} if method == 'listOptions' else {'sensorIndex','optionId','value'} if method == 'setOption' else {'sensorIndex','optionId'}
    if set(value) != expected: raise Rejected('input')
    index = value['sensorIndex']
    if type(index) is not int or index not in session.sensors: raise Rejected('ownership')
    sensor = session.sensors[index]
    if method == 'listOptions':
        offset, limit = value['offset'], value['limit']
        if type(offset) is not int or not 0 <= offset <= 1024 or type(limit) is not int or not 1 <= limit <= 128: raise Rejected('input')
        options = sensor.get_supported_options()
        if len(options) > 1024: raise Failure('capacity')
        return {'sensorIndex': index, 'offset': offset, 'total': len(options), 'options': [enumeration(o) for o in options[offset:offset+limit]]}
    option_id = value['optionId']
    if type(option_id) is not int or not 0 <= option_id < int(session.sdk.option.count): raise Rejected('unsupported')
    option = session.sdk.option(option_id)
    if not sensor.supports(option): raise Rejected('unsupported')
    readonly = sensor.is_option_read_only(option)
    bounds = sensor.get_option_range(option)
    if method == 'setOption':
        if session.playback is not None or {'sensorIndex':index,'optionId':option_id} not in session.o.get('writableOptions',[]): raise Rejected('ownership')
        number = value['value']
        if type(number) not in (int,float) or not math.isfinite(number) or not math.isfinite(bounds.min) or not math.isfinite(bounds.max) or not bounds.min <= number <= bounds.max: raise Rejected('input')
        if readonly: raise Rejected('unsupported')
        # SDK remains authoritative for step/grid,model,mode and dependency constraints.
        sensor.set_option(option, number)
    number = sensor.get_option(option)
    description = sensor.get_option_value_description(option, number)
    return {'sensorIndex': index, 'option': enumeration(option), 'readOnly': readonly, 'value': number,
            'description': text(sensor.get_option_description(option),8192),
            'valueDescription': None if description is None else text(description,8192),
            'range': {'min': bounds.min, 'max': bounds.max, 'step': bounds.step, 'default': bounds.default}}
