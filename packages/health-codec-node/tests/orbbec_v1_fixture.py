"""Independent legacy contract fixture;missing v2 methods are deliberately inaccessible."""
from enum import IntEnum
import importlib.util
from pathlib import Path
from types import SimpleNamespace as N
import ctypes as C
import sys
import threading
import time
import orbbec_fixture as f

path=Path(__file__).resolve().parents[1]/'src/integrations/orbbec/sdk-v1/bridge.py'
if not path.is_file():path=Path(__file__).resolve().parent/'node_modules/health-codec-node/src/integrations/orbbec/sdk-v1/bridge.py'
spec=importlib.util.spec_from_file_location('orbbec_legacy_bridge',path);bridge=importlib.util.module_from_spec(spec);spec.loader.exec_module(bridge)
class Stream(IntEnum):DEPTH_STREAM=1;COLOR_STREAM=2;IR_STREAM=3;LEFT_IR_STREAM=4;RIGHT_IR_STREAM=5;ACCEL_STREAM=8;GYRO_STREAM=9
class FrameType(IntEnum):DEPTH_FRAME=1;COLOR_FRAME=2;IR_FRAME=3;LEFT_IR_FRAME=4;RIGHT_IR_FRAME=5;ACCEL_FRAME=8;GYRO_FRAME=9
class SensorType(IntEnum):DEPTH_SENSOR=1;COLOR_SENSOR=2;IR_SENSOR=3;ACCEL_SENSOR=8;GYRO_SENSOR=9
class Profile(f.Profile):
    def __getattribute__(self,name):
        if name=='get_extrinsic_to':raise AttributeError(name)
        return super().__getattribute__(name)
    def get_distortion(self):return N(**{k:(-.0 if k=='k1' else .125) for k in ['k1','k2','k3','k4','k5','k6','p1','p2']})
class Frame(f.Frame):
    def __getattribute__(self,name):
        if name in ('get_stream_profile','get_pixel_type'):raise AttributeError(name)
        return super().__getattribute__(name)
    def as_ir_frame(self):return self
    def get_data_source(self):return SensorType.DEPTH_SENSOR
    def get_format(self):return f.Format.RGB if self.mode=='wrong-frame' else self.p.fmt
class Sensor(f.Sensor):
    def dispatch(self,p,callback):
        def send():
            frame=Frame(p,self.sdk.mode);callback(frame);C.memset(C.addressof(frame.storage),0,12)
        thread=threading.Thread(target=send);thread.start();thread.join()
class Device(f.Device):
    def __init__(self,sdk):
        super().__init__(sdk)
        self.sensors.rows=[Sensor(sdk,f.SensorType.DEPTH_SENSOR,[Profile(Stream.DEPTH_STREAM,f.Format.Y16),Profile(Stream.DEPTH_STREAM,f.Format.MJPG)]),Sensor(sdk,f.SensorType.ACCEL_SENSOR,[Profile(Stream.ACCEL_STREAM,f.Format.ACCEL)]),Sensor(sdk,SensorType.IR_SENSOR,[Profile(Stream.IR_STREAM,f.Format.Y16)])]
    def get_bool_property_range(self,id):raise RuntimeError('Legacy bool range C++ return type is not registered')
class Devices:
    def __init__(self,sdk):self.sdk=sdk
    def get_count(self):return 2 if self.sdk.mode=='duplicate' else 1
    def get_device_serial_number_by_index(self,i):return self.sdk.o.get('serial','FIX-discover')
    def get_device_uid_by_index(self,i):return 'native/uid'
    def get_device_pid_by_index(self,i):return 1
    def get_device_vid_by_index(self,i):return 2
    def get_device_by_index(self,i):
        assert self.sdk.o['operation']!='discover','Unopened discovery must not open any device'
        return Device(self.sdk)
class Context:
    def __init__(self,sdk):self.sdk=sdk;self.changed=None
    def enable_net_device_enumeration(self,value):assert value==self.sdk.o['networkDevices']
    def query_devices(self):assert not self.sdk.o.get('network');return Devices(self.sdk)
    def create_net_device(self,address,port):
        assert self.sdk.o['network']=={'address':address,'port':port}
        return Device(self.sdk)
    def set_device_changed_callback(self,callback):
        first=self.changed is None;self.changed=callback
        if first and self.sdk.mode=='removed':
            def remove():time.sleep(.15);callback(Devices(self.sdk),None)
            threading.Thread(target=remove,daemon=True).start()
class SDK:
    OBStreamType,OBFrameType,OBSensorType,OBFormat,OBFrameMetadataType,OBPropertyType,OBPermissionType=Stream,FrameType,SensorType,f.Format,f.Metadata,f.PropertyType,f.Permission
    def __init__(self,o):self.o=o;self.mode=o.get('serial','FIX-normal').removeprefix('FIX-');self.main=threading.get_ident();self.playback=None
    def Context(self,*args):return Context(self)

# Exercise the real binary fingerprint admission path without loading vendor code.
def factory(options):
    if options.get('serial')=='FIX-loader-probe':return bridge.Session(options)
    session=bridge.Session(options,SDK(options))
    if options.get('serial')=='FIX-wrong-family':session.meta['sdk']='v2'
    return session
if __name__=='__main__':bridge.main(factory)
