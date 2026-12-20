"""Original synthetic public SDK test double;executes production helper/projection/wire.
No vendor package/source/hardware. The trusted host selects this file explicitly.
"""
import importlib.util
import os
from pathlib import Path
import sys
import tempfile
import threading
import time

path = Path(__file__).resolve().parents[1] / 'src/integrations/eyelink/bridge.py'
if not path.is_file():
    path = Path(__file__).resolve().parent / 'node_modules/health-codec-node/src/integrations/eyelink/bridge.py'
spec = importlib.util.spec_from_file_location('eyelink_bridge', path)
bridge = importlib.util.module_from_spec(spec)
spec.loader.exec_module(bridge)


class Data:
    def __init__(self, values):
        self.values = values
    def __getattr__(self, name):
        if name not in self.values:
            raise AttributeError(name)
        return lambda: self.values[name]


def payload(shape, eye):
    return {k: Data(payload(eye, eye)) if t == 'eye' else
            (-0.0, -32768.0) if t == 'xy' else (1., 2., 3.) if t == 'xyz' else
            [1, 2, 3, 4] if t == 'numbers' else [-1] if t == 'integers' else
            False if t == 'boolean' else 'native\x00message' if t == 'text' else
            2**63-1 if t == 'time' else 0 for k, t in shape.items()}


class Tracker:
    def __init__(self, options):
        self.o = options
        self.mode = int(options['address'].split('.')[-1])
        self.thread = threading.get_ident()
        self.path = Path(tempfile.gettempdir()) / ('health-codec-eyelink-' + options['address'] + '.log')
        self.path.write_text('', encoding='utf-8')
        self.index, self.calls = 0, 0
        self.active, self.file_open, self.command_count = False, False, 0
        self.codes = [200, 24, 63, 3, 4, 5, 6, 7, 8, 9, 25, 28]
        if self.mode == 7:
            self.codes = [15]
        self.log('listener')
    def log(self, method):
        if threading.get_ident() != self.thread:
            raise RuntimeError('SDK thread changed')
        with self.path.open('a', encoding='utf-8') as out:
            out.write(method + '\n')
    def open(self, address, busytest):
        self.log('open:' + str(busytest))
        if address != self.o['address'] or busytest != 1:
            raise RuntimeError('wrong endpoint or takeover')
        if self.mode == 3:
            raise RuntimeError('occupied')
        if self.mode == 12:
            time.sleep(120)
    def isConnected(self):
        self.log('connected')
        return 2 if self.mode == 2 else 0 if self.mode == 9 and self.calls else 1
    def getCurrentMode(self):
        self.log('mode')
        return 4 if self.mode == 4 or self.active else 1
    def getTrackerVersionString(self):
        return 'synthetic tracker'
    def startRecording(self, *flags):
        self.log('start:' + str(tuple(flags)))
        if flags != ((1,1,1,1) if self.file_open else (0, 0, 1, 1)):
            raise RuntimeError('unexpected file writes')
        if self.mode == 14:
            raise RuntimeError('partial start')
        self.active = True
        return 23 if self.mode == 5 else 0
    def isRecording(self):
        self.calls += 1
        self.log('recording')
        return 2 if self.mode == 17 else 0
    def getDataCount(self, samples, events):
        self.log('count')
        return 99999 if self.mode == 6 else len(self.codes) - self.index
    def getNextData(self):
        self.log('next')
        if self.mode == 13:
            time.sleep(120)
        if self.index >= len(self.codes):
            return 0
        self.code = self.codes[self.index]
        self.index += 1
        return self.code
    def getFloatData(self):
        self.log('float')
        if self.mode == 19:
            return None
        kind = bridge.CODES[self.code]
        data = payload(self.o['schemas'][kind], self.o['eyeSchema'])
        data['getType'] = self.code if self.mode != 15 else 0
        if kind == 'sample':
            data['getLeftEye'].values['getPupilSize'] = float('nan')
            data['getRightEye'] = None
            data['getHeadPositionX'] = float('inf')
        if self.mode == 16:
            data['getPPD'] = [1, 2, 3]
        return Data(data)
    def stopRecording(self):
        self.log('stop')
        if self.mode in (10,55):
            raise RuntimeError('stop failed')
        self.active = False
    def sendCommand(self, command):
        self.log('command:' + command)
        self.command_count += 1
        return 14 if self.mode == 49 and self.command_count == 2 else 0
    def sendMessage(self, message):
        self.log('message:' + message)
        return 0
    def trackerTime(self):
        return 2**63-1
    def getTrackerVersion(self):
        return 4
    def getModeData(self):
        self.log('mode-data')
        return (2,1000,1,0,2)
    def getCalibrationResult(self):
        return 27 if self.mode == 42 else 0
    def getCalibrationMessage(self):
        return 'native calibration message'
    def doDriftCorrect(self,x,y,draw,allow_setup):
        self.log('drift:' + str((x,y,draw,allow_setup)))
        return 27 if self.mode == 42 else 0
    def doTrackerSetup(self):
        self.log('setup')
    def openDataFile(self,name):
        self.log('edf-open:' + name)
        self.file_open = True
        return 19 if self.mode == 54 else 0
    def closeDataFile(self):
        self.log('edf-close')
        if self.mode == 47:
            return 17
        self.file_open = False
        return 0
    def receiveDataFile(self,source,destination,opt):
        self.log('edf-transfer:' + source + ':' + str(opt))
        data = b'synthetic EyeLink EDF\x00\xff'
        Path(destination).write_bytes(data)
        if self.mode == 56:
            (Path(self.o['edf']['localDirectory']) / source).write_bytes(b'existing')
        return len(data) + (1 if self.mode == 45 else 0)
    def close(self):
        self.log('close')
        return 9 if self.mode == 11 else 0


class SDK:
    IN_IDLE_MODE, IN_RECORD_MODE = 1, 4
    def __init__(self, options):
        self.options = options
    def EyeLinkListener(self):
        # Both Python and native stdout must be isolated from the wire.
        print('synthetic SDK banner')
        os.write(1, b'synthetic C banner\n')
        if os.name == 'nt':
            import ctypes
            kernel = ctypes.WinDLL('kernel32', use_last_error=True)
            kernel.GetStdHandle.argtypes, kernel.GetStdHandle.restype = [ctypes.c_ulong], ctypes.c_void_p
            kernel.WriteFile.argtypes = [ctypes.c_void_p, ctypes.c_void_p, ctypes.c_ulong, ctypes.c_void_p, ctypes.c_void_p]
            data, count = b'synthetic Win32 banner\n', ctypes.c_ulong()
            if not kernel.WriteFile(kernel.GetStdHandle(0xfffffff5), data, len(data), ctypes.byref(count), None):
                raise RuntimeError('native stdout failed')
        self.tracker = Tracker(self.options)
        return self.tracker
    class EyeLinkCustomDisplay:
        pass
    def openGraphicsEx(self,display):
        self.tracker.log('graphics:open')
        if self.tracker.mode == 52:
            raise RuntimeError('partial graphics hook')
        return 12 if self.tracker.mode == 57 else None
    def closeGraphics(self):
        self.tracker.log('graphics:close')
        if self.tracker.mode == 53:
            raise RuntimeError('graphics close failed')
    def EyeLink(self, *args):
        raise RuntimeError('must not invoke default-writing convenience constructor')


if __name__ == '__main__':
    bridge.main(lambda options: bridge.Session(options, SDK(options)))
