"""Original simulated SDK;production callbacks,CPython buffer copy,queue and wire.
No camera,SDK binary or NumPy imported. Padded memoryviews own real test storage.
"""
import ctypes as C
from datetime import timedelta
from enum import IntEnum
import importlib.util
from pathlib import Path
import struct
import queue
import sys
import threading
import time
from types import SimpleNamespace as N

path=Path(__file__).resolve().parents[1]/'src/integrations/realsense/bridge.py'
if not path.is_file():path=Path(__file__).resolve().parent/'node_modules/health-codec-node/src/integrations/realsense/bridge.py'
spec=importlib.util.spec_from_file_location('realsense_bridge',path)
bridge=importlib.util.module_from_spec(spec);spec.loader.exec_module(bridge)
from buffers import Buffer

class Stream(IntEnum):depth=1;color=2;infrared=3;accel=4;gyro=5
class Format(IntEnum):z16=1;y8=2;y16=3;rgb8=4;bgr8=5;rgba8=6;bgra8=7;motion_xyz32f=8
class Info(IntEnum):name=0;serial_number=1;firmware_version=2;count=3
class Metadata(IntEnum):counter=0;exposure=1;count=2
class Domain(IntEnum):hardware_clock=0
class Zero(IntEnum):none=0
class Option(IntEnum):exposure=0;temperature=1;gain=2;count=3
class Status(IntEnum):stopped=0;playing=1;paused=2

class Profile:
    def __init__(self,stream,fmt,uid,width=2,height=2):self.s,self.f,self.uid,self.w,self.h=stream,fmt,uid,width,height
    def stream_type(self):return self.s
    def format(self):return self.f
    def unique_id(self):return self.uid
    def stream_index(self):return 0
    def fps(self):return 30 if self.s in (Stream.depth,Stream.color) else 200
    def is_video_stream_profile(self):return self.s in (Stream.depth,Stream.color)
    def is_motion_stream_profile(self):return not self.is_video_stream_profile()
    def as_video_stream_profile(self):return self
    def as_motion_stream_profile(self):return self
    def width(self):return self.w
    def height(self):return self.h
    def get_intrinsics(self):return N(width=self.w,height=self.h,ppx=.5,ppy=.5,fx=10.,fy=11.,model=Zero.none,coeffs=[-0.,0.,0.,0.,0.])
    def get_motion_intrinsics(self):return N(data=[[1.,0.,0.,.1],[0.,1.,0.,.2],[0.,0.,1.,.3]],noise_variances=[1.,2.,3.],bias_variances=[4.,5.,6.])
    def get_extrinsics_to(self,other):return N(rotation=[1.,0.,0.,0.,1.,0.,0.,0.,1.],translation=[-0.,1.,2.])

class Frame:
    def __init__(self,p,mode):
        self.p=p;self.mode=mode
        if p.s==Stream.depth:self.raw=((b'\x10\x20'*p.w+b'\xfa'*64)*p.h if p.w>2 else bytes([0,1,2,3,250,251,4,5,6,7,252,253]))
        elif p.s==Stream.color:self.raw=bytes(range(12))
        else:self.raw=struct.pack('<fff',1.,-0.,float('nan'))
        self.storage=(C.c_ubyte*len(self.raw)).from_buffer_copy(self.raw)
        if p.s==Stream.depth:
            self.shape=(C.c_ssize_t*2)(p.h,p.w);self.strides=(C.c_ssize_t*2)(p.w*2+64 if p.w>2 else 6,2)
            self.buffer=Buffer(buf=C.addressof(self.storage),obj=None,len=p.w*p.h*2,itemsize=2,readonly=1,ndim=2,format=b'H',shape=self.shape,strides=self.strides)
            f=C.pythonapi.PyMemoryView_FromBuffer;f.argtypes=[C.POINTER(Buffer)];f.restype=C.py_object
            self.view=f(C.byref(self.buffer))
        else:self.view=memoryview(self.storage)
    def get_profile(self):return self.p
    def get_data_size(self):return len(self.raw)
    def get_data(self):return self.view
    def get_frame_number(self):return 2**63+1
    def get_timestamp(self):return -0.
    def get_frame_timestamp_domain(self):return Domain.hardware_clock
    def supports_frame_metadata(self,key):return int(key)==0
    def get_frame_metadata(self,key):return 2**63+5
    def is_video_frame(self):return self.p.is_video_stream_profile()
    def as_video_frame(self):return self
    def is_motion_frame(self):return self.p.is_motion_stream_profile()
    def as_motion_frame(self):return self
    def as_depth_frame(self):return self
    def get_motion_data(self):return N(x=1.,y=-0.,z=float('nan'))
    def get_width(self):return self.p.w
    def get_height(self):return self.p.h
    def get_stride_in_bytes(self):return 1 if self.mode=='bad-stride' else self.p.w*2+64 if self.p.w>2 else 6
    def get_bits_per_pixel(self):return 16 if self.p.s==Stream.depth else 24
    def get_units(self):return .001

class Notification:
    def __init__(self,mode='normal'):
        self.mode=mode
        self.serialized_data='\U0001f4a1'*32768 if mode=='max-note' else 'original\x00log'
    def get_serialized_data(self):raise RuntimeError('wrong SDK binding must not be used')
    def get_timestamp(self):return 123.5
    def get_category(self):return Zero.none
    def get_severity(self):return Zero.none
    def get_description(self):return '\U0001f4a1'*4096 if self.mode=='max-note' else 'original notification'

class Sensor:
    def __init__(self,sdk,index,profiles):self.sdk,self.index,self.profiles=sdk,index,profiles;self.note=None;self.values={0:10.,1:float("nan"),2:-0.}
    def check(self,method):
        if threading.get_ident()!=self.sdk.main:raise RuntimeError('control SDK thread changed')
        self.sdk.calls.append((self.index,method))
    def get_stream_profiles(self):return self.profiles
    def get_supported_options(self):self.check('options');return [Option.exposure,Option.temperature,Option.gain]
    def supports(self,option):return option in (Option.exposure,Option.temperature,Option.gain)
    def get_option(self,option):self.check('get-option');return self.values[int(option)]
    def get_option_range(self,option):return N(min=0.,max=100.,step=1.,default=10.)
    def get_option_description(self,option):return 'native option'
    def get_option_value_description(self,option,value):return None
    def is_option_read_only(self,option):return option==Option.temperature
    def set_option(self,option,value):
        self.check('set-option')
        if self.sdk.mode=='write-fail':raise RuntimeError('uncertain application')
        self.values[int(option)]=round(value)
    def open(self,profiles):self.check('open');self.selected=profiles
    def set_notifications_callback(self,callback):self.check('notify');self.note=callback
    def start(self,callback):
        self.check('start');self.callback=callback
        if self.sdk.mode.startswith('large'):
            self.jobs=queue.Queue(maxsize=1);self.done=threading.Event();self.frame=Frame(self.selected[0],self.sdk.mode)
            def produce():
                while True:
                    job=self.jobs.get()
                    if job is None:return
                    for _ in range(job):callback(self.frame)
                    self.done.set()
            self.producer=threading.Thread(target=produce,daemon=True);self.producer.start()
            return
        if self.sdk.playback and self.sdk.playback.paused:return
        self.dispatch(callback)
        if self.sdk.mode=='start-fail':raise RuntimeError('partial start')
        if self.sdk.mode=='hang':time.sleep(120)
    def dispatch(self,callback):
        def dispatch():
            for p in self.selected:
                frame=Frame(p,self.sdk.mode);callback(frame)
                if self.sdk.mode=='recycle':C.memset(C.addressof(frame.storage),0,len(frame.raw))
            self.note(Notification(self.sdk.mode))
        t=threading.Thread(target=dispatch);t.start();t.join()
    def stop(self):
        self.check('stop')
        if hasattr(self,'jobs'):self.jobs.put(None);self.producer.join(1);assert not self.producer.is_alive()
        if self.sdk.mode=='stop-fail':raise RuntimeError('stop failed')
    def close(self):self.check('close')

class Device:
    def __init__(self,sdk):
        self.sdk=sdk
        self.sensors=[Sensor(sdk,0,[Profile(Stream.depth,Format.z16,10,1920 if sdk.mode.startswith('large') else 2,1080 if sdk.mode.startswith('large') else 2),Profile(Stream.color,Format.rgb8,11)]),Sensor(sdk,1,[Profile(Stream.accel,Format.motion_xyz32f,12),Profile(Stream.gyro,Format.motion_xyz32f,13)])]
    def supports(self,key):return key!=Info.count
    def get_info(self,key):return {Info.name:'synthetic camera',Info.serial_number:self.sdk.o.get('serial','FIX-normal'),Info.firmware_version:'synthetic'}[key]
    def query_sensors(self):return self.sensors

class Playback(Device):
    def __init__(self,sdk,path):super().__init__(sdk);self.path=path;self.paused=True;self.position=0
    def pause(self):self.paused=True
    def resume(self):
        self.paused=False
        for sensor in self.sensors:
            if hasattr(sensor,'callback'):sensor.dispatch(sensor.callback)
        self.position=2**63+3
    def set_real_time(self,value):self.real_time=value
    def is_real_time(self):return self.real_time
    def get_duration(self):return timedelta(seconds=2,microseconds=345)
    def get_position(self):return self.position
    def current_status(self):return Status.paused if self.paused else Status.playing
    def seek(self,value):
        assert all(not hasattr(s,'selected') for s in self.sensors),'seek must precede open'
        self.position=((value.days*86400+value.seconds)*1000000+value.microseconds)*1000

class Recorder:
    def __init__(self,sdk,path,device,compression):
        self.sdk,self.path,self.device=sdk,Path(path),device
        self.paused=False
        self.path.write_bytes(b'SQLite format 3\0' if sdk.mode=='ros2' else b'#ROSBAG V2.0\n')
        if sdk.mode=='sidecar':self.path.with_suffix('.bag-wal').write_bytes(b'uncheckpointed')
    def supports(self,key):return self.device.supports(key)
    def get_info(self,key):return self.device.get_info(key)
    def query_sensors(self):return self.device.query_sensors()
    def pause(self):self.paused=True
    def resume(self):self.paused=False
    def __del__(self):
        try:
            with self.path.open('ab') as file:file.write(b'finalized at native destruction')
        except Exception:pass

class Context:
    def __init__(self,sdk):self.sdk=sdk;self.device=Device(sdk);self.hook=None
    def load_device(self,path):self.sdk.playback=Playback(self.sdk,path);return self.sdk.playback
    def unload_device(self,path):
        assert path==self.sdk.playback.path
        self.sdk.playback=None
    def query_devices(self):return [] if self.sdk.mode=='missing' else [self.device]
    def set_devices_changed_callback(self,callback):
        self.hook=callback
        if self.sdk.mode=='removed' and len(self.sdk.calls)==0:
            def remove():time.sleep(.25);callback(N(was_removed=lambda d:d is self.device))
            threading.Thread(target=remove,daemon=True).start()

class SDK:
    camera_info,stream,format,frame_metadata_value,option=Info,Stream,Format,Metadata,Option
    def __init__(self,options):
        global FINAL_MODE
        self.o=options;self.mode=options.get('serial','FIX-normal').removeprefix('FIX-');self.main=threading.get_ident();self.calls=[];self.playback=None
        FINAL_MODE=self.mode
    def context(self):
        if self.mode=='bad-runtime':raise RuntimeError('runtime gate must precede any SDK context')
        return Context(self)
    def recorder(self,path,device,compression):return Recorder(self,path,device,compression)

class Session(bridge.Session):
    def __init__(self,options):
        sdk=SDK(options)
        if sdk.mode=='bad-runtime':
            import buffers
            buffers._SUPPORTED=False
        super().__init__(options,sdk)
        if sdk.mode=='bad-provenance':self.meta['acquisition']='playback'
    def pull(self):
        if self.sdk.mode.startswith('large') and not self.records and not self.fatal:
            sensor=self.sensors[0];sensor.done.clear();sensor.jobs.put(3 if self.sdk.mode=='large-overflow' else 1)
            if not sensor.done.wait(2):raise bridge.Failure('device')
        return super().pull()

if __name__=='__main__':
    FINAL_MODE=''
    bridge.main(Session)
    if FINAL_MODE=='exit-fail':sys.exit(23)
