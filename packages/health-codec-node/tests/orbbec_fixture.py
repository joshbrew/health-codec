"""Original SDK contract simulator. Production capsule copy/queue/wire;no vendor or NumPy."""
import ctypes as C
from enum import IntEnum
import importlib.util
from pathlib import Path
import sys
import threading
import time
from types import SimpleNamespace as N

p=Path(__file__).resolve().parents[1]/'src/integrations/orbbec/sdk-v2/bridge.py'
if not p.is_file():p=Path(__file__).resolve().parent/'node_modules/health-codec-node/src/integrations/orbbec/sdk-v2/bridge.py'
spec=importlib.util.spec_from_file_location('orbbec_bridge',p);bridge=importlib.util.module_from_spec(spec);spec.loader.exec_module(bridge)
class Stream(IntEnum):DEPTH_STREAM=1;COLOR_STREAM=2;IR_STREAM=3;LEFT_IR_STREAM=4;RIGHT_IR_STREAM=5;LEFT_COLOR_STREAM=6;RIGHT_COLOR_STREAM=7;ACCEL_STREAM=8;GYRO_STREAM=9
class FrameType(IntEnum):DEPTH_FRAME=1;COLOR_FRAME=2;IR_FRAME=3;LEFT_IR_FRAME=4;RIGHT_IR_FRAME=5;LEFT_COLOR_FRAME=6;RIGHT_COLOR_FRAME=7;ACCEL_FRAME=8;GYRO_FRAME=9
class SensorType(IntEnum):DEPTH_SENSOR=1;COLOR_SENSOR=2;ACCEL_SENSOR=8;GYRO_SENSOR=9
class Format(IntEnum):UNKNOWN_FORMAT=-1;Y16=1;Z16=2;Y8=3;RGB=4;BGR=5;RGBA=6;BGRA=7;ACCEL=8;GYRO=9;MJPG=10
class Metadata(IntEnum):COUNTER=0;EXPOSURE=1;COUNT=2
class Access(IntEnum):OB_DEVICE_EXCLUSIVE_ACCESS=1
class Zero(IntEnum):NONE=0
class PropertyType(IntEnum):OB_BOOL_PROPERTY=0;OB_INT_PROPERTY=1;OB_FLOAT_PROPERTY=2;OB_STRUCT_PROPERTY=3
class Permission(IntEnum):PERMISSION_READ=1;PERMISSION_WRITE=2;PERMISSION_READ_WRITE=3
class PlaybackStatus(IntEnum):STOPPED=0;PLAYING=1;PAUSED=2
class NativeArray:
    def __init__(self,value):self.value=value
    def tolist(self):return self.value
    def __iter__(self):raise RuntimeError('Use canonical bulk array conversion,not native array scalar iteration')
class Profile:
    def __init__(self,stream,fmt):self.stream,self.fmt=stream,fmt
    def get_type(self):return self.stream
    def get_format(self):return self.fmt
    def is_video_stream_profile(self):return self.stream not in (Stream.ACCEL_STREAM,Stream.GYRO_STREAM)
    def is_accel_stream_profile(self):return self.stream==Stream.ACCEL_STREAM
    def is_gyro_stream_profile(self):return self.stream==Stream.GYRO_STREAM
    def as_video_stream_profile(self):return self
    def as_accel_stream_profile(self):return self
    def as_gyro_stream_profile(self):return self
    def get_width(self):return 2
    def get_height(self):return 2
    def get_fps(self):return 30
    def get_sample_rate(self):return 1
    def get_full_scale_range(self):return 1
    def get_intrinsic(self):
        if self.is_video_stream_profile():return N(width=2,height=2,fx=10.,fy=11.,cx=.5,cy=.5)
        return N(noise_density=-0.,random_walk=.1,reference_temp=25.,bias=NativeArray([1.,2.,3.]),gravity=NativeArray([0.,0.,1.]),scale_misalignment=NativeArray(list(range(9))),temp_slope=NativeArray([.1]*9))
    def get_distortion(self):return N(**{k:0. for k in ['k1','k2','k3','k4','k5','k6','p1','p2']},model=Zero.NONE)
    def get_extrinsic_to(self,other):return N(rot=NativeArray([[1.,0.,0.],[0.,1.,0.],[0.,0.,1.]]),transform=NativeArray([-0.,1.,2.]))
class Profiles:
    def __init__(self,p):self.profiles=p
    def get_count(self):return len(self.profiles)
    def get_stream_profile_by_index(self,i):return self.profiles[i]
CAPSULE_NAME=b'frame_data_pointer'
NEW=C.PYFUNCTYPE(C.py_object,C.c_void_p,C.c_char_p,C.c_void_p)(('PyCapsule_New',C.pythonapi))
class Frame:
    def __init__(self,p,mode):
        self.p,self.mode=p,mode
        raw=bytes([0,1,2,3,250,251,4,5,6,7,252,253])
        self.storage=(C.c_ubyte*len(raw)).from_buffer_copy(raw)
    def get_type(self):return FrameType(int(self.p.stream))
    def get_format(self):return self.p.fmt
    def get_stream_profile(self):return self.p
    def get_data_size(self):return 1 if self.mode=='short' else 12
    def get_data(self):raise RuntimeError('full-frame NumPy getter must never be used')
    def get_data_pointer(self):return NEW(C.addressof(self.storage),b'wrong_name' if self.mode=='wrong-capsule' else CAPSULE_NAME,None)
    def get_index(self):return 2**63+1
    def get_timestamp_us(self):return 2**63+2
    def get_system_timestamp_us(self):return 2**63+3
    def get_global_timestamp_us(self):return 0
    def has_metadata(self,key):return int(key)==0
    def get_metadata_value(self,key):return -(2**63)
    def as_video_frame(self):return self
    def as_depth_frame(self):return self
    def as_accel_frame(self):return self
    def as_gyro_frame(self):return self
    def get_width(self):return 2
    def get_height(self):return 2
    def get_pixel_type(self):return Zero.NONE
    def get_pixel_available_bit_size(self):return 16
    def get_depth_scale(self):return .1
    def get_metadata_size(self):return 65537 if self.mode=='metadata-large' else 4
    def get_metadata(self):return memoryview(bytes([255,0,1,2]))
    def get_x(self):return -0.
    def get_y(self):return float('nan')
    def get_z(self):return -1.
    def get_temperature(self):return 26.5
class Sensor:
    def __init__(self,sdk,typ,profiles):self.sdk,self.type,self.profiles=sdk,typ,Profiles(profiles)
    def check(self):assert threading.get_ident()==self.sdk.main
    def get_type(self):return self.type
    def get_stream_profile_list(self):return self.profiles
    def start(self,p,callback):
        self.check();self.selected=p;self.callback=callback
        if self.sdk.playback and self.sdk.playback.paused:return
        self.dispatch(p,callback)
        if self.sdk.mode=='start-fail':raise RuntimeError('partial start')
        if self.sdk.mode=='hang':time.sleep(120)
    def dispatch(self,p,callback):
        def send():
            f=Frame(p,self.sdk.mode);callback(f)
            # SDK recycles its storage as soon as callback returns.
            C.memset(C.addressof(f.storage),0,12)
        thread=threading.Thread(target=send);thread.start();thread.join()
    def stop(self):
        self.check()
        if self.sdk.mode=='stop-fail':raise RuntimeError('stop failed')
class SensorList:
    def __init__(self,sdk):self.rows=[Sensor(sdk,SensorType.DEPTH_SENSOR,[Profile(Stream.DEPTH_STREAM,Format.Y16),Profile(Stream.DEPTH_STREAM,Format.MJPG),Profile(Stream.DEPTH_STREAM,Format.UNKNOWN_FORMAT)]),Sensor(sdk,SensorType.ACCEL_SENSOR,[Profile(Stream.ACCEL_STREAM,Format.ACCEL)]),Sensor(sdk,SensorType.GYRO_SENSOR,[Profile(Stream.GYRO_STREAM,Format.GYRO)])]
    def get_count(self):return len(self.rows)
    def get_sensor_by_index(self,i):return self.rows[i]
class Device:
    def __init__(self,sdk):self.sdk=sdk;self.sensors=SensorList(sdk);self.values={10:False,11:5,12:float("nan"),13:2}
    def get_sensor_list(self):return self.sensors
    def get_device_info(self):return N(get_firmware_version=lambda:'synthetic',get_hardware_version=lambda:'synthetic',get_serial_number=lambda:'OTHER' if self.sdk.mode in ('wrong-opened','wrong-network') else self.sdk.o['serial'],get_uid=lambda:'native/uid',get_name=lambda:'original simulated camera',get_pid=lambda:1,get_vid=lambda:2,get_connection_type=lambda:'synthetic')
    def get_device_state(self):return 2**63+1
    def get_support_property_count(self):return 5
    def get_supported_property(self,index):
        return [N(id=10,name='native bool',type=PropertyType.OB_BOOL_PROPERTY,permission=Permission.PERMISSION_READ_WRITE),N(id=11,name='native int',type=PropertyType.OB_INT_PROPERTY,permission=Permission.PERMISSION_READ_WRITE),N(id=12,name='native float',type=PropertyType.OB_FLOAT_PROPERTY,permission=Permission.PERMISSION_READ_WRITE),N(id=13,name='native read-only',type=PropertyType.OB_INT_PROPERTY,permission=Permission.PERMISSION_READ),N(id=14,name='native struct',type=PropertyType.OB_STRUCT_PROPERTY,permission=Permission.PERMISSION_READ)][index]
    def is_property_supported(self,id,permission):return id!=13 or permission==Permission.PERMISSION_READ
    def get_bool_property_range(self,id):return N(cur=self.values[id],min=False,max=True,step=True,default_value=False)
    def get_int_property_range(self,id):return N(current=self.values[id],min=0,max=100,step=1,default_value=5)
    def get_float_property_range(self,id):return N(current=self.values[id],min=0.,max=10.,step=.1,default_value=.5)
    def get_bool_property(self,id):return self.values[id]
    def get_int_property(self,id):return self.values[id]
    def get_float_property(self,id):return self.values[id]
    def set_bool_property(self,id,value):self.values[id]=value
    def set_int_property(self,id,value):
        if self.sdk.mode=='write-fail':raise RuntimeError('unknown applied state')
        self.values[id]=value
    def set_float_property(self,id,value):self.values[id]=round(value,1)
    def set_device_state_changed_callback(self,callback):
        if not hasattr(self,'state_callback'):callback(2**63+2,'original\x00state')
        self.state_callback=callback
class Devices:
    def __init__(self,sdk,removed=False):self.sdk,self.removed=sdk,removed
    def get_count(self):return 0 if self.sdk.mode=='missing' else 1
    def get_device_name_by_index(self,i):return 'original simulated camera'
    def get_device_serial_number_by_index(self,i):return self.sdk.o.get('serial','FIX-discover')
    def get_device_uid_by_index(self,i):return 'native/uid'
    def get_device_connection_type_by_index(self,i):return 'synthetic'
    def get_device_pid_by_index(self,i):return 1
    def get_device_vid_by_index(self,i):return 2
    def get_device_by_index(self,i,access):assert access==Access.OB_DEVICE_EXCLUSIVE_ACCESS;return Device(self.sdk)
class Context:
    def __init__(self,sdk):self.sdk=sdk
    def enable_net_device_enumeration(self,enabled):assert enabled==self.sdk.o['networkDevices']
    def query_devices(self):
        assert not self.sdk.o.get('network'),'direct network must not enumerate'
        return Devices(self.sdk)
    def create_net_device(self,address,port,access):
        assert self.sdk.o['network']=={'address':address,'port':port} and access==Access.OB_DEVICE_EXCLUSIVE_ACCESS
        return Device(self.sdk)
    def register_device_changed_callback(self,callback):
        if self.sdk.mode=='removed':
            def remove():time.sleep(.2);callback(Devices(self.sdk,True),None)
            threading.Thread(target=remove,daemon=True).start()
        return 0
    def unregister_device_changed_callback(self,token):assert token==0
class RecordDevice:
    def __init__(self,device,path,compression):
        self.device,self.path=device,Path(path);self.path.write_bytes(b'#ROSBAG V2.0\n')
    def pause(self):pass
    def resume(self):pass
    def __del__(self):
        try:
            with self.path.open('ab') as file:file.write(b'finalized after native stop')
            if self.device.sdk.mode=='record-error':self.path.rename(str(self.path)+'_error')
        except Exception:pass
class Playback(Device):
    def __init__(self,sdk,path):
        super().__init__(sdk);self.path=path;self.paused=True;self.position=0;self.status_callback=None
    def pause(self):
        self.paused=True
        if self.status_callback:self.status_callback(PlaybackStatus.PAUSED)
    def resume(self):
        self.paused=False
        if self.status_callback:self.status_callback(PlaybackStatus.PLAYING)
        for sensor in self.sensors.rows:
            if hasattr(sensor,'callback'):sensor.dispatch(sensor.selected,sensor.callback)
        self.position=2**63+10
    def seek(self,value):
        assert all(not hasattr(s,'selected') for s in self.sensors.rows)
        self.position=0 if self.sdk.mode=='seek-fail' else value
    def set_playback_rate(self,value):self.rate=value
    def get_playback_status(self):return PlaybackStatus.PAUSED if self.paused else PlaybackStatus.PLAYING
    def get_position(self):return self.position
    def get_duration(self):return 2**63+20
    def set_playback_status_change_callback(self,callback):self.status_callback=callback
class SDK:
    OBStreamType,OBFrameType,OBSensorType,OBFormat,OBFrameMetadataType,OBDeviceAccessMode,OBPropertyType,OBPermissionType=Stream,FrameType,SensorType,Format,Metadata,Access,PropertyType,Permission
    def __init__(self,o):self.o=o;self.mode=o.get('serial','FIX-normal').removeprefix('FIX-');self.main=threading.get_ident();self.playback=None
    def Context(self,*args):return Context(self)
    def RecordDevice(self,*args):return RecordDevice(*args)
    def PlaybackDevice(self,path):self.playback=Playback(self,path);return self.playback
if __name__=='__main__':bridge.main(lambda o:bridge.Session(o,SDK(o)))
