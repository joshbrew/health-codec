"""Original resource simulator:reused native memory/one producer thread,production Orbbec lifecycle."""
import ctypes as C
import importlib.util
import os
from pathlib import Path
import queue
import sys
import threading
from types import SimpleNamespace as N
import orbbec_fixture as v2
import orbbec_v1_fixture as v1

FAMILY=None
FINAL_MODE=None
FRAME_BYTES=(1920*2+64)*1080
class LargeProfile(v2.Profile):
    def get_width(self):return 1920
    def get_height(self):return 1080
    def get_intrinsic(self):return N(width=1920,height=1080,fx=1000.,fy=1001.,cx=960.,cy=540.)
class LargeFrame(v2.Frame):
    def __init__(self,profile,mode):
        self.p,self.mode=profile,mode
        row=b'\x10\x20'*1920+b'\xfa'*64
        self.storage=(C.c_ubyte*FRAME_BYTES).from_buffer_copy(row*1080)
    def get_data_size(self):return FRAME_BYTES
    def get_width(self):return 1920
    def get_height(self):return 1080
class LegacyLargeFrame(LargeFrame):
    def __getattribute__(self,name):
        if name in ('get_stream_profile','get_pixel_type'):raise AttributeError(name)
        return super().__getattribute__(name)
class LargeSensor(v2.Sensor):
    def start(self,p,callback):
        self.check();self.selected=p;self.callback=callback
        self.jobs=queue.Queue(maxsize=1);self.done=threading.Event();self.frame=(LegacyLargeFrame if FAMILY=='v1' else LargeFrame)(p,self.sdk.mode)
        def produce():
            while True:
                count=self.jobs.get()
                if count is None:return
                for _ in range(count):
                    # Restore reused native buffer,then recycle it immediately after callback.
                    C.memmove(C.addressof(self.frame.storage),b'\x10\x20',2)
                    callback(self.frame)
                    C.memset(C.addressof(self.frame.storage),0,2)
                self.done.set()
        self.producer=threading.Thread(target=produce,daemon=True);self.producer.start()
    def stop(self):
        self.check();self.jobs.put(None);self.producer.join(1)
        if self.producer.is_alive():raise RuntimeError('producer failed to stop')
class Device:
    def __init__(self,base,sdk):
        self.base,self.sdk=base,sdk
        if sdk.mode.startswith('large'):
            base.sensors.rows=[LargeSensor(sdk,v2.SensorType.DEPTH_SENSOR,[LargeProfile(v2.Stream.DEPTH_STREAM,v2.Format.Y16)])]
    def __getattr__(self,name):return getattr(self.base,name)
    def set_device_state_changed_callback(self,callback):
        if self.sdk.mode=='max-state':
            if not hasattr(self,'state_hooked'):callback(2**63+2,'\U0001f600'*4096)
            self.state_hooked=True
        else:self.base.set_device_state_changed_callback(callback)
class Devices:
    def __init__(self,base,sdk):self.base,self.sdk=base,sdk
    def __getattr__(self,name):return getattr(self.base,name)
    def get_device_by_index(self,*args):return Device(self.base.get_device_by_index(*args),self.sdk)
class Context:
    def __init__(self,base,sdk):self.base,self.sdk=base,sdk
    def __getattr__(self,name):return getattr(self.base,name)
    def query_devices(self):return Devices(self.base.query_devices(),self.sdk)
class ResourceSDK:
    def __init__(self,options):
        self.base=(v1.SDK if options['sdk']=='v1' else v2.SDK)(options)
    def __getattr__(self,name):return getattr(self.base,name)
    def Context(self,*args):
        if self.mode=='bad-runtime':raise RuntimeError('runtime gate must run before SDK context')
        return Context(self.base.Context(*args),self.base)

def factory(options):
    global FAMILY,FINAL_MODE
    FINAL_MODE=options.get('serial','').removeprefix('FIX-')
    FAMILY=options['sdk'];bridge=v1.bridge if FAMILY=='v1' else v2.bridge
    if options.get('serial')=='FIX-bad-runtime':
        import buffers
        buffers.SUPPORTED=False
    base=bridge.Session
    class Session(base):
        def __init__(self,o):
            super().__init__(o,ResourceSDK(o))
            if self.sdk.mode=='bad-provenance':self.meta['acquisition']='injected'
        def pull(self):
            if self.sdk.mode.startswith('large') and not self.records and not self.fatal:
                sensor=self.sensors[0];sensor.done.clear();sensor.jobs.put(3 if self.sdk.mode=='large-overflow' else 1)
                if not sensor.done.wait(2):raise RuntimeError('producer deadline')
            return super().pull()
    return Session(options)
if __name__=='__main__':
    # Both adapters invoke exactly the same production main/wire lifecycle.
    v2.bridge.main(factory)
    if FINAL_MODE=='exit-fail':os._exit(23)
