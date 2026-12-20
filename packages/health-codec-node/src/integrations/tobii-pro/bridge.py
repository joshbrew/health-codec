"""Independent optional Tobii Pro2.1 dictionary boundary. No vendor implementation/binary bundled.
SDK callbacks snapshot into bounded queues;native calls stay on the main helper thread.
Only the stdin thread reads commands;canonical health-wire v1 preserves nonfinite/int64/bytes.
"""
from collections import deque
import importlib.metadata
import os
from pathlib import Path
import queue
import sys
import threading
import time

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'transports' / 'process' / 'python'))
from health_wire import read, write
sys.path.insert(0, str(Path(__file__).resolve().parent))
from controls import ControlOwner, identity

STREAMS = {'gaze': ['EYETRACKER_GAZE_DATA'], 'eyeOpenness': ['EYETRACKER_EYE_OPENNESS_DATA'],
           'externalSignal': ['EYETRACKER_EXTERNAL_SIGNAL'], 'timeSynchronization': ['EYETRACKER_TIME_SYNCHRONIZATION_DATA'],
           'userPosition': ['EYETRACKER_USER_POSITION_GUIDE'], 'eyeImages': ['EYETRACKER_EYE_IMAGES'],
           'streamErrors': ['EYETRACKER_STREAM_ERRORS'],
           'notifications': ['EYETRACKER_NOTIFICATION_' + n for n in ['CALIBRATION_MODE_ENTERED', 'CALIBRATION_MODE_LEFT', 'CALIBRATION_CHANGED', 'CONNECTION_LOST', 'CONNECTION_RESTORED', 'DISPLAY_AREA_CHANGED', 'GAZE_OUTPUT_FREQUENCY_CHANGED', 'EYE_TRACKING_MODE_CHANGED', 'DEVICE_FAULTS', 'DEVICE_WARNINGS', 'STREAM_BUFFER_OVERFLOW']]}
CAPABILITIES = {'gaze': 'capability_has_gaze_data', 'eyeOpenness': 'capability_has_eye_openness_data', 'eyeImages': 'capability_has_eye_images', 'externalSignal': 'capability_has_external_signal'}
GUARDS = ['EYETRACKER_STREAM_ERRORS', 'EYETRACKER_NOTIFICATION_CONNECTION_LOST', 'EYETRACKER_NOTIFICATION_STREAM_BUFFER_OVERFLOW']

class Failure(Exception):
    def __init__(self, code): self.code = code

def integer(v, low, high):
    if type(v) is not int or not low <= v <= high: raise Failure('input')
    return v

def load_sdk():
    try:
        if importlib.metadata.version('tobii-research') != '2.1.0': raise Failure('backend-version')
        import tobii_research
        return tobii_research
    except Failure: raise
    except Exception: raise Failure('backend-missing')

def runtime(sdk):
    return {'packageVersion': '2.1.0', 'sdkVersion': sdk.__version__, 'pythonVersion': list(sys.version_info[:3])}

class Discovery:
    def __init__(self, options, sdk=None):
        sdk = sdk or load_sdk()
        maximum = integer(options['maxDevices'], 1, 256)
        devices = sdk.find_all_eyetrackers()
        if len(devices) > maximum: raise Failure('capacity')
        # Preserve SDK order/duplicates;no subscriptions/selection or ownership claims.
        self.meta = {**runtime(sdk), 'devices': [identity(t) for t in devices]}
    def close(self): return {'forced': False, 'subscriptionsStopped': True, 'calibrationLeft': True, 'calibrationWasActive': False}

def snapshot(value, maximum):
    size, nodes, active = 0, 0, set()
    def copy(v, depth):
        nonlocal size, nodes
        nodes += 1
        size += 16
        if nodes > 32768 or depth > 16 or size > maximum: raise Failure('capacity')
        if v is None or type(v) in (bool, int, float): return v
        if isinstance(v, str):
            size += len(v)*2
            if size > maximum: raise Failure('capacity')
            return v
        if isinstance(v, (bytes, bytearray)):
            size += len(v)
            if size > maximum: raise Failure('capacity')
            return bytes(v)
        if not isinstance(v, (dict, list, tuple)) or id(v) in active: raise Failure('format')
        if len(v) > 8192: raise Failure('capacity')
        active.add(id(v))
        if isinstance(v, dict):
            out = {}
            for k, x in v.items():
                if not isinstance(k, str): raise Failure('format')
                size += len(k)*2
                out[k] = copy(x, depth+1)
        else: out = [copy(x, depth+1) for x in v]
        active.remove(id(v))
        return out
    result = copy(value, 0)
    return result, size

class Session:
    def __init__(self, options, sdk=None):
        self.o, self.sdk = options, sdk
        self.closed, self.fatal, self.sequence, self.fault_record = False, None, 0, None
        self.lock, self.subscriptions = threading.Lock(), []
        self.count = self.bytes = 0
        self.streams = options['streams']
        if not isinstance(self.streams, list) or not 1 <= len(self.streams) <= 8 or len(set(self.streams)) != len(self.streams) or any(s not in STREAMS for s in self.streams): raise Failure('input')
        self.maximum = integer(options['maxBufferedRecords'], 1, 8192)
        self.max_bytes = integer(options['maxBufferedBytes'], 4096, 16777216)
        self.batch = integer(options['batchRecords'], 1, 64)
        self.queues = {s: deque() for s in self.streams}
        if sdk is None: self.sdk = load_sdk()
        self.tracker = self.controls = None
        try:
            self.tracker = self.sdk.EyeTracker(options['address'])
            self.controls = ControlOwner(self.tracker, self.sdk, options, Failure)
            self.meta = self.inspect()
            if self.meta['serial_number'] != options['serial'] or self.meta['address'] != options['address']: raise Failure('ownership')
            for s in self.streams:
                if s in CAPABILITIES and CAPABILITIES[s] not in self.meta['device_capabilities']: raise Failure('unsupported')
            selected = {name: s for s in self.streams for name in STREAMS[s]}
            for name in GUARDS: selected.setdefault(name, None)
            # Integrity callbacks must be active before selected acquisition starts.
            names = GUARDS + [n for n in selected if n not in GUARDS]
            for name in names:
                kind = getattr(self.sdk, name)
                callback = self.callback(selected[name], kind, name in GUARDS)
                self.subscriptions.append((kind, callback))
                self.tracker.subscribe_to(kind, callback, as_dictionary=True)
            if self.fatal: raise Failure(self.fatal)
        except Exception:
            self.close()
            raise

    def inspect(self):
        t = self.tracker
        return {'address': t.address, 'serial_number': t.serial_number, 'device_name': t.device_name, 'model': t.model,
                'firmware_version': t.firmware_version, 'runtime_version': t.runtime_version, 'device_capabilities': list(t.device_capabilities),
                **runtime(self.sdk),
                'streams': self.streams[:], 'queuePolicy': 'fail-closed', 'maxBufferedRecords': self.maximum, 'maxBufferedBytes': self.max_bytes, 'batchRecords': self.batch, 'controlPolicy': list(self.controls.policy)}

    def command(self, method, value):
        with self.lock:
            if self.closed: raise Failure('closed')
            if self.fatal: return {'failure': {'code': self.fatal, 'record': self.fault_record}}
        result = self.controls.invoke(method, value)
        with self.lock:
            if self.fatal: return {'failure': {'code': self.fatal, 'record': self.fault_record}}
        return result

    def callback(self, stream, subscription, guard):
        def accept(data):
            # No SDK calls or pipe writes from callback threads. Fail closed on loss/disconnect/error.
            with self.lock:
                if self.closed or self.fatal: return
                if guard:
                    try:
                        payload, size = snapshot(data, 262144)
                        self.sequence += 1
                        self.fault_record = {'stream': 'streamErrors' if subscription == getattr(self.sdk, 'EYETRACKER_STREAM_ERRORS') else 'notifications', 'subscription': subscription, 'sequence': self.sequence, 'data': payload}
                        self.fatal = 'device'
                    except Exception: self.fatal = 'format'
                    return
                if stream is None: return
                try:
                    if self.count >= self.maximum: raise Failure('capacity')
                    payload, size = snapshot(data, min(1048576, self.max_bytes-self.bytes))
                    if not isinstance(payload, dict): raise Failure('format')
                    self.sequence += 1
                    self.queues[stream].append(({'stream': stream, 'subscription': subscription, 'sequence': self.sequence, 'data': payload}, size))
                    self.count += 1
                    self.bytes += size
                except Exception as e: self.fatal = e.code if isinstance(e, Failure) else 'format'
        return accept

    def pull(self, stream):
        with self.lock:
            if self.closed: raise Failure('closed')
            if self.fatal: return {'failure': {'code': self.fatal, 'record': self.fault_record}}
            if stream not in self.queues: raise Failure('input')
            if not self.queues[stream]: return None
            records = []
            # Bound one response to1MiB of native dictionaries as well as64 records.
            total = 0
            while self.queues[stream] and len(records) < self.batch:
                record, size = self.queues[stream][0]
                if records and total+size > 1048576: break
                self.queues[stream].popleft()
                records.append(record)
                self.count -= 1
                self.bytes -= size
                total += size
            return {'stream': stream, 'records': records}

    def close(self):
        with self.lock:
            if self.closed: return self.report
            self.closed = True
        stopped = True
        calibration = self.controls.close() if self.controls else {'calibrationLeft': True, 'calibrationWasActive': False}
        for kind, callback in reversed(self.subscriptions):
            try: self.tracker.unsubscribe_from(kind, callback)
            except Exception: stopped = False
        with self.lock:
            self.subscriptions.clear()
            for q in self.queues.values(): q.clear()
            self.count = self.bytes = 0
        self.tracker = None
        self.report = {'forced': not stopped or not calibration['calibrationLeft'], 'subscriptionsStopped': stopped, **calibration}
        return self.report

def main(session_factory=Session, discovery_factory=Discovery):
    # A raw duplicate avoids a daemon holding BufferedReader's finalization lock
    # when an idle lease expires while the parent keeps stdin open.
    pipe, wire, session = os.fdopen(os.dup(0), 'rb', buffering=0), sys.stdout.buffer, None
    try:
        first = read(pipe, 8388608)
        if not first or first.get('method') not in ('init', 'discover'): raise Failure('input')
        options = first.get('args', {})
        session = session_factory(options) if first['method'] == 'init' else discovery_factory(options)
        write(wire, {'id': first['id'], 'value': session.meta})
        commands = queue.Queue(maxsize=1)
        def reader():
            try:
                while True:
                    request = read(pipe, 8388608)
                    commands.put(request)
                    if request is None or request.get('method') == 'close': return
            except Exception: commands.put(None)
        threading.Thread(target=reader, daemon=True).start()
        while True:
            try: request = commands.get(timeout=integer(options['leaseMs'], 1000, 60000)/1000)
            except queue.Empty: break
            if request is None: break
            method, args = request.get('method'), request.get('args', {})
            integer(request['id'], 1, 9007199254740991)
            if method == 'close':
                write(wire, {'id': request['id'], 'value': session.close()})
                session = None
                break
            if first['method'] == 'discover': raise Failure('input')
            if method == 'read':
                if not isinstance(args, dict) or set(args) != {'stream'}: raise Failure('input')
                value = session.pull(args['stream'])
            elif method == 'control':
                if not isinstance(args, dict) or set(args) != {'method', 'value'} or not isinstance(args['method'], str): raise Failure('input')
                value = session.command(args['method'], args['value'])
            else: raise Failure('input')
            write(wire, {'id': request['id'], 'value': value})
    except Exception as error:
        try: write(wire, {'type': 'failed', 'error': {'code': error.code if isinstance(error, Failure) else 'device'}})
        except Exception: pass
    finally:
        if session:
            try: session.close()
            except Exception: pass

if __name__ == '__main__': main()
