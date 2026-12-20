"""Original synthetic C-ABI functions;never loads the Bertec DLL. Exercises the real ctypes session/pipe."""
import ctypes as C
import base64
import json
from pathlib import Path
import sys
import importlib.util
import time

root=Path(__file__).resolve().parent
bridge_path=root/'node_modules/health-codec-node/src/integrations/bertec/bridge.py'
if not bridge_path.is_file():bridge_path=root.parent/'src/integrations/bertec/bridge.py'
reference_path=root/'fixtures/bertec-reference.json'
if not reference_path.is_file():reference_path=root/'bertec-reference.json'
if not reference_path.is_file():reference_path=root.parents[1]/'health-codec/tests/fixtures/bertec-reference.json'
spec=importlib.util.spec_from_file_location('bertec_bridge',bridge_path);bridge=importlib.util.module_from_spec(spec);spec.loader.exec_module(bridge)
reference=json.loads(reference_path.read_text())

class Function:
    def __init__(self,fn):self.fn=fn
    def __call__(self,*args):return self.fn(*args)

class Library:
    def __init__(self,mode='normal'):
        self.capacity=1024;self.buffer=None;self.row=0;self.calls=[];self.version=0x257;self.status=-50;self.autozero=1
        self.mode=mode
        self.control=bridge.Control(24,0,0,0,0,0)
        self.averaging=1;self.lowpass=1;self.reads=0;self.stream_started=False
        if mode=='wrong-version':self.version=0x256
        self.infos=[base64.b64decode(v) for v in reference['infos']]
        if mode in ('controls','preflight-error','control-mismatch','filter-mismatch','settings-drift','limits-error','start-hang'):
            self.infos=[v[:81]+bytes([1])+v[82:] for v in self.infos]
        if mode=='no-pins':
            self.infos=[v[:81]+bytes([0])+v[82:] for v in self.infos]
        self.frames=[base64.b64decode(v) for v in reference['frames']]
        # Deliberately dirty undefined native memory. Production bridge must clear
        # padding/inactive slots while retaining every defined IEEE/counter word.
        dirty=bytearray(self.infos[0]);dirty[82:84]=b'\xa5\xa5';dirty[200:616]=b'\xa5'*416;self.infos[0]=bytes(dirty)
        for row,frame in enumerate(self.frames):
            dirty=bytearray(frame);dirty[4:8]=b'\xa5'*4
            for device,count in enumerate([6,32]):
                at=8+168*device
                dirty[at+4+4*count:at+136]=b'\xa5'*(132-4*count)
                dirty[at+162:at+168]=b'\xa5'*6
            self.frames[row]=bytes(dirty)
    def __getattr__(self,name):
        if not name.startswith('bertec_'):raise AttributeError(name)
        def invoke(*args):
            op=name[7:];self.calls.append(op)
            if op=='LibraryVersion':return self.version
            if op=='Init':return 123
            if op=='GetStatus':return -4 if self.mode=='overflow' and self.buffer is not None else self.status
            if op=='GetDeviceCount':return len(self.infos)
            if op=='GetDeviceInfo':C.memmove(args[2],self.infos[args[1]],616);return 0
            if op=='ChangeMaxBufferedDataSize':self.capacity=args[1];return 0
            if op=='GetMaxBufferedDataSize':return self.capacity
            if op=='SetEnableAutozero':self.autozero=args[1];return 0
            if op=='GetEnableAutozero':return self.autozero
            if op=='SetAveraging':
                assert not self.stream_started
                self.averaging=args[1];return 0
            if op=='SetLowpassFiltering':
                assert not self.stream_started
                self.lowpass=args[1];return 0
            if op=='GetAveraging':return 999 if self.mode=='settings-drift' and self.reads else self.averaging
            if op=='GetLowpassFiltering':return 999 if self.mode=='filter-mismatch' else self.lowpass
            if op=='CanStartDataStream':return -500 if self.mode=='preflight-error' else 0
            if op=='StartDataStream':
                if self.mode=='start-hang':time.sleep(120)
                assert 'ZeroNow' not in self.calls
                self.control=bridge.Control.from_buffer_copy(C.string_at(args[1],24));self.stream_started=True
                if self.mode=='control-mismatch':self.control.syncPinMode=1
                if self.control.syncPinMode in (3,5,6):self.averaging=0;self.lowpass=0
                return 0
            if op=='GetCurrentDataStreamControl':C.memmove(args[1],bytes(self.control),24);return 0
            if op=='GetZeroLevelNoiseValue':return -2.5
            if op=='GetFrequencyGenerationLimits':
                assert args[2]==0
                if self.mode=='limits-error':return -600
                C.cast(args[3],C.POINTER(C.c_float))[0]=12.5;C.cast(args[4],C.POINTER(C.c_float))[0]=4000.0;return 0
            if op=='AllocateReadBufferedData':
                self.buffer=C.create_string_buffer(len(self.frames[0]));C.cast(args[1],C.POINTER(C.c_size_t))[0]=len(self.frames[0]);return C.addressof(self.buffer)
            if op=='ReadBufferedDataStream':
                self.reads+=1
                if self.mode=='hang':time.sleep(120)
                if self.row==3:self.row=0;return 0
                C.memmove(args[1],self.frames[self.row],len(self.frames[0]));self.row+=1;return 1
            if op=='GetLastBufferedFrameCounterValue':return 2**64-1
            if op in ('DeviceDataRate','ReadCurrentSyncPulseRate','EffectiveDataRate'):
                C.cast(args[-2],C.POINTER(C.c_float))[0]=1000.0;C.cast(args[-1],C.POINTER(C.c_uint64))[0]=2**64-1;return 0
            return 0
        fn=Function(invoke);setattr(self,name,fn);return fn

if __name__=='__main__':bridge.main(lambda options:bridge.Session(options,Library(Path(options['libraryPath']).stem)))
