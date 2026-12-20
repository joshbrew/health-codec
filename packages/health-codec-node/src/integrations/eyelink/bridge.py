"""Independent optional PyLink adapter. Vendor SDK is host-installed, never bundled.
SDK calls are serialized on the helper main thread;one bounded stdin reader thread.
No SDK-side convenience constructor, default settings, arbitrary dispatcher or retry.
"""
import importlib.metadata
import os
from pathlib import Path
import queue
import sys
import threading

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'transports' / 'process' / 'python'))
from health_wire import read, write
sys.path.insert(0, str(Path(__file__).resolve().parent))
from controls import Controls

VERSION = '2.2.596.0'
CODES = {200: 'sample', 3: 'eyeEvent', 4: 'eyeEvent', 5: 'eyeEvent', 6: 'eyeEvent',
         7: 'eyeEvent', 8: 'eyeEvent', 9: 'eyeEvent', 24: 'message', 25: 'button', 28: 'input', 63: 'lost'}


class Failure(Exception):
    def __init__(self, code, status=None, cleanup=None):
        self.code, self.status, self.cleanup = code, status, cleanup


def integer(v, low, high):
    if type(v) is not int or not low <= v <= high:
        raise Failure('input')
    return v


def load_sdk():
    try:
        if importlib.metadata.version('sr-research-pylink') != VERSION:
            raise Failure('backend-version')
        import pylink
        if pylink.__version__ != VERSION:
            raise Failure('backend-version')
        return pylink
    except Failure:
        raise
    except Exception:
        raise Failure('backend-missing')


def schema(value):
    # Sent once by the trusted JS host from the canonical immutable core schema.
    # Only zero-argument data getters, never commands/attribute writes/arguments.
    if type(value) is not dict or not 1 <= len(value) <= 64:
        raise Failure('input')
    for name, kind in value.items():
        if type(name) is not str or not name.isidentifier() or not name.startswith(('get', 'is')) or kind not in ('time', 'integer', 'number', 'boolean', 'text', 'xy', 'xyz', 'numbers', 'integers', 'eye'):
            raise Failure('input')
    return value


class Session:
    def __init__(self, options, sdk=None):
        self.tracker = None
        self.opened = False
        self.stop_needed = self.started = self.closed = False
        self.active = self.mode_ready = False
        self.recording_stopped = True
        self.controls = None
        self.report = None
        self.sequence = 0
        self.batch = integer(options['batchRecords'], 1, 32)
        self.maximum = integer(options['maxQueuedRecords'], 1, 16384)
        self.schemas = options['schemas']
        if type(self.schemas) is not dict or set(self.schemas) != set(CODES.values()) | {'raw'}:
            raise Failure('input')
        for item in self.schemas.values():
            schema(item)
        self.eye_schema = schema(options['eyeSchema'])
        if options['recording'] not in ('owned-link', 'manual-link'):
            raise Failure('input')
        sdk = sdk or load_sdk()
        try:
            # Public lower-level listener avoids EyeLink's automatic parser/filter writes.
            self.tracker = sdk.EyeLinkListener()
            # Nonzero busytest must not disconnect an existing primary owner.
            self.tracker.open(options['address'], 1)
            self.opened = True
            if self.tracker.isConnected() != 1:
                raise Failure('ownership')
            mode = self.tracker.getCurrentMode()
            if type(mode) is not int or not (mode & sdk.IN_IDLE_MODE) or (mode & sdk.IN_RECORD_MODE):
                raise Failure('ownership')
            version = self.tracker.getTrackerVersionString()
            if type(version) is not str or not 1 <= len(version) <= 2048:
                raise Failure('format')
            self.meta = {'address': options['address'], 'sdkVersion': VERSION,
                         'trackerVersion': version, 'pupilUnit': 'unknown'}
            self.controls = Controls(self, options, sdk, Failure)
            if options['recording'] == 'owned-link':
                self.start()
        except Exception as error:
            receipt = self.close()
            if isinstance(error, Failure):
                error.cleanup = receipt
                raise
            raise Failure('device', cleanup=receipt)

    def start(self):
        # Mark before call:partial failure still requires a stop attempt.
        self.stop_needed = True
        self.recording_stopped = False
        file = int(self.controls.edf_open) if self.controls else 0
        status = self.tracker.startRecording(file, file, 1, 1)
        if type(status) is not int or status != 0:
            raise Failure('device', status if type(status) is int else None)
        self.started = self.active = True
        self.mode_ready = False
        return status

    def stop(self):
        # One attempt,including failures. Cleanup must not repeat a failed native stop.
        self.stop_needed = False
        self.tracker.stopRecording()
        self.active = False
        self.recording_stopped = True

    def project(self, value, shape):
        if value is None:
            raise Failure('format')
        result = {}
        for name, kind in shape.items():
            v = getattr(value, name)()
            if kind == 'eye':
                v = None if v is None else self.project(v, self.eye_schema)
            elif kind in ('xy', 'xyz', 'numbers', 'integers'):
                maximum = {'xy': 2, 'xyz': 3, 'numbers': 64, 'integers': 8}[kind]
                if type(v) not in (tuple, list) or len(v) > maximum or (kind in ('xy', 'xyz') and len(v) != maximum):
                    raise Failure('format')
                if any(type(x) not in (int, float) or (type(x) is int and abs(x) > 9007199254740991) or (kind == 'integers' and type(x) is not int) for x in v):
                    raise Failure('format')
                v = list(v)
            elif kind == 'text':
                if type(v) is not str or len(v.encode('utf-16-le', errors='surrogatepass')) > 8192:
                    raise Failure('capacity')
            elif kind == 'boolean':
                if type(v) is not bool:
                    raise Failure('format')
            elif kind in ('integer', 'time'):
                if type(v) is not int or (kind == 'integer' and abs(v) > 9007199254740991) or not -(2**63) <= v < 2**63:
                    raise Failure('format')
            elif type(v) not in (int, float) or (type(v) is int and abs(v) > 9007199254740991):
                raise Failure('format')
            result[name] = v
        return result

    def pull(self):
        if self.closed:
            raise Failure('closed')
        if not self.active:
            raise Failure('ownership')
        if self.tracker.isConnected() != 1:
            raise Failure('device')
        status = self.tracker.isRecording()
        if type(status) is not int or status != 0:
            raise Failure('device', status if type(status) is int else None)
        count = self.tracker.getDataCount(1, 1)
        if type(count) is not int or count < 0:
            raise Failure('format')
        if count > self.maximum:
            raise Failure('capacity')
        records = []
        for _ in range(self.batch):
            code = self.tracker.getNextData()
            if type(code) is not int:
                raise Failure('format')
            if code == 0:
                break
            if code not in CODES:
                raise Failure('unsupported', code)
            value = self.tracker.getFloatData()
            kind = CODES[code]
            data = self.project(value, self.schemas[kind])
            if data['getType'] != code:
                raise Failure('format')
            records.append({'kind': kind, 'sequence': self.sequence, 'data': data})
            if kind in ('sample', 'eyeEvent'):
                self.mode_ready = True
            self.sequence += 1
        if not records:
            return None
        return {'clock': {'unit': 'ms', 'epoch': None, 'domain': 'eyelink-tracker'}, 'records': records}

    def close(self):
        if self.closed:
            return self.report
        self.closed = True
        stopped, disconnected = self.recording_stopped, self.tracker is None
        close_status = None
        controls = {'edfClosed': True, 'edfCloseStatus': None, 'graphicsClosed': True}
        if self.tracker is not None:
            if self.stop_needed:
                try:
                    self.stop()
                except Exception:
                    pass
            stopped = self.recording_stopped
            controls = self.controls.close() if self.controls else {'edfClosed': True, 'edfCloseStatus': None, 'graphicsClosed': True}
            if self.opened:
                try:
                    status = self.tracker.close()
                    close_status = status if type(status) is int and abs(status) <= 9007199254740991 else None
                    disconnected = type(status) is int and status == 0
                except Exception:
                    pass
        self.tracker = None
        self.report = {'forced': not (stopped and disconnected), 'recordingStopped': stopped,
                       'recordingWasStarted': self.started, 'connectionClosed': disconnected,
                       'connectionCloseStatus': close_status}
        self.report.update(controls)
        self.report['forced'] = self.report['forced'] or not controls['edfClosed'] or not controls['graphicsClosed']
        return self.report


def main(session_factory=Session):
    # Keep private wire stdout;redirect Python AND native C stdout to stderr before
    # importing SDK (PyLink prints a banner). No SDK bytes can corrupt the wire.
    wire = os.fdopen(os.dup(1), 'wb', buffering=0)
    os.dup2(2, 1)
    if os.name == 'nt':
        # DLLs may use Win32's handle instead of Python's CRT descriptor.
        import ctypes
        import msvcrt
        redirect = ctypes.WinDLL('kernel32', use_last_error=True).SetStdHandle
        redirect.argtypes, redirect.restype = [ctypes.c_ulong, ctypes.c_void_p], ctypes.c_int
        if not redirect(0xfffffff5, msvcrt.get_osfhandle(2)):
            raise OSError('stdout redirect failed')
    pipe = os.fdopen(os.dup(0), 'rb', buffering=0)
    session = None
    commands = None
    try:
        first = read(pipe, 4194304)
        if not first or first.get('method') != 'init':
            raise Failure('input')
        options = first.get('args', {})
        lease = integer(options['leaseMs'], 1000, 60000)
        session = session_factory(options)
        write(wire, {'id': first['id'], 'value': session.meta}, 4194304)
        commands = queue.Queue(maxsize=1)

        def reader():
            try:
                while True:
                    request = read(pipe, 4194304)
                    commands.put(request)
                    if request is None or request.get('method') == 'close':
                        return
            except Exception:
                commands.put(None)

        threading.Thread(target=reader, daemon=True).start()
        while True:
            try:
                request = commands.get(timeout=lease / 1000)
            except queue.Empty:
                raise Failure('device')
            if request is None:
                break
            integer(request['id'], 1, 9007199254740991)
            method = request.get('method')
            if method == 'close':
                write(wire, {'id': request['id'], 'value': session.close()}, 4194304)
                session = None
                break
            if method == 'read' and request.get('args', {}) == {}:
                value = session.pull()
            elif method == 'control':
                args = request.get('args', {})
                if type(args) is not dict or set(args) != {'method', 'value'}:
                    raise Failure('input')
                try:
                    value = session.controls.invoke(args['method'], args['value'])
                except Failure as error:
                    if error.code not in ('input', 'ownership', 'unsupported'):
                        raise
                    value = {'rejected': error.code}
            else:
                raise Failure('input')
            write(wire, {'id': request['id'], 'value': value}, 4194304)
    except Exception as error:
        # Cleanup before reporting the failure;then acknowledge the parent's close
        # using its actual request id. Partial startup receipts are retained too.
        receipt = session.close() if session is not None else getattr(error, 'cleanup', None)
        session = None
        receipt = receipt or {'forced': False, 'recordingStopped': True, 'recordingWasStarted': False, 'connectionClosed': True, 'edfClosed': True, 'edfCloseStatus': None, 'graphicsClosed': True}
        try:
            write(wire, {'type': 'failed', 'error': {'code': error.code if isinstance(error, Failure) else 'device',
                                                  **({'nativeStatus': error.status} if isinstance(error, Failure) and error.status is not None else {})}}, 4194304)
            # Once started,the stdin reader is the sole pipe reader,including faults.
            request = commands.get() if commands is not None else read(pipe, 4194304)
            if request is not None and request.get('method') == 'close':
                write(wire, {'id': request['id'], 'value': receipt}, 4194304)
        except Exception:
            pass
    finally:
        if session is not None:
            try:
                session.close()
            except Exception:
                pass


if __name__ == '__main__':
    main()
