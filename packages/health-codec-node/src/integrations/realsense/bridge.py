"""Independent optional SDK2.59.1 direct sensor boundary;no vendor backend bundled.
Main thread owns SDK setup/cleanup. SDK callbacks synchronously copy bounded frames
into one aggregate fail-closed deque. Never pipeline/syncer/latest-frame polling.
"""
from collections import deque
import importlib.metadata
import os
from pathlib import Path
import queue
import sys
import threading

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'transports' / 'process' / 'python'))
from health_wire import read, write
sys.path.insert(0, str(Path(__file__).resolve().parent))
from buffers import copy_frame_buffer, require_supported_runtime
from controls import control, Rejected, duration_us
from datetime import timedelta

VERSION = '2.59.1.11053'
BPP = {'z16': 2, 'y8': 1, 'y16': 2, 'rgb8': 3, 'bgr8': 3, 'rgba8': 4, 'bgra8': 4}


class Failure(Exception):
    def __init__(self, code, cleanup=None): self.code, self.cleanup = code, cleanup


def integer(v, low, high):
    if type(v) is not int or not low <= v <= high: raise Failure('format')
    return v


def enumeration(v): return {'id': int(v), 'name': str(v)}


def text(v, maximum=4096):
    if type(v) is not str or len(v.encode('utf-16-le', errors='surrogatepass')) > maximum*2: raise Failure('capacity')
    return v


def info(device, sdk):
    return {str(v): text(device.get_info(v)) for k,v in sdk.camera_info.__members__.items()
            if k != 'count' and device.supports(v)}


def load_sdk():
    try:
        if importlib.metadata.version('pyrealsense2') != VERSION: raise Failure('backend-version')
        import pyrealsense2
        return pyrealsense2
    except Failure: raise
    except Exception: raise Failure('backend-missing')


def selection(profile, sensor, sdk):
    stream = next((s for s in ('depth','color','infrared','accel','gyro') if profile.stream_type() == getattr(sdk.stream,s)), None)
    format = next((f for f in (*BPP, 'motion_xyz32f') if profile.format() == getattr(sdk.format,f)), None)
    if stream is None or format is None: return None
    out = {'sensorIndex': sensor, 'stream': stream, 'format': format, 'index': profile.stream_index(), 'fps': profile.fps()}
    if not 0<=out['index']<=31 or not 1<=out['fps']<=4000:return None
    if stream in ('accel','gyro'):
        return out if format == 'motion_xyz32f' and profile.is_motion_stream_profile() else None
    if not profile.is_video_stream_profile() or format not in BPP or (stream == 'depth' and format != 'z16'): return None
    video = profile.as_video_stream_profile()
    if not 1<=video.width()<=8192 or not 1<=video.height()<=8192:return None
    return {**out, 'width': video.width(), 'height': video.height()}


def profile_data(p, selected):
    video = motion = None
    if 'width' in selected:
        try:
            v = p.as_video_stream_profile().get_intrinsics()
            video = {k: getattr(v,k) for k in ('width','height','ppx','ppy','fx','fy')}
            video.update(model=enumeration(v.model), coeffs=list(v.coeffs))
        except Exception: video = None
    else:
        try:
            v = p.as_motion_stream_profile().get_motion_intrinsics()
            motion = {'data': [list(row) for row in v.data], 'noiseVariances': list(v.noise_variances), 'biasVariances': list(v.bias_variances)}
        except Exception: motion = None
    return {'selection': selected, 'uniqueId': p.unique_id(), 'nativeStream': enumeration(p.stream_type()),
            'nativeFormat': enumeration(p.format()), 'videoIntrinsics': video, 'motionIntrinsics': motion}


class Session:
    def __init__(self, options, sdk=None):
        try: require_supported_runtime()
        except ValueError: raise Failure('backend-version')
        self.sdk, self.o = sdk or load_sdk(), options
        self.lock, self.records = threading.Lock(), deque()
        self.closed, self.fatal, self.report = False, None, None
        self.started, self.opened, self.notified = [], [], []
        self.count = self.bytes = self.sequence = 0
        self.removal_hook = False
        self.context = self.device = None
        self.playback = self.recorder = None
        self.playback_loaded = False
        self.acquisition = 'playback' if options.get('playback') else 'recording' if options.get('recording') else 'live'
        self.sensors = {}
        self.last_notification = None
        self.selections, self.profiles = options.get('streams', []), []
        self.max_records = integer(options.get('maxBufferedRecords',128),1,8192)
        self.max_bytes = integer(options.get('maxBufferedBytes',16777216),4096,134217728)
        self.frame_bytes = integer(options.get('maxFrameBytes',8388608),1,33554432)
        self.batch = integer(options.get('batchRecords',16),1,32)
        self.batch_bytes = integer(options.get('batchBytes',4194304),4096,33554432)
        self.metadata_ids = [integer(i,0,255) for i in options.get('metadata',[])]
        if len(self.metadata_ids)>64 or len(set(self.metadata_ids))!=len(self.metadata_ids): raise Failure('input')
        try:
            self.context = self.sdk.context()
            if options.get('playback'):
                self.playback = self.context.load_device(options['playback']['path'])
                self.playback_loaded = True
                self.playback.pause()
                self.playback.set_real_time(options['playback']['realTime'])
                start = options['playback']['startUs']
                if start > duration_us(self.playback): raise Failure('input')
                if start: self.playback.seek(timedelta(microseconds=start))
                devices = [self.playback]
            else: devices = self.context.query_devices()
            if len(devices)>64: raise Failure('capacity')
            if options['operation'] == 'discover':
                self.meta = {'sdkVersion': VERSION, 'devices': [info(d,self.sdk) for d in devices]}
                return
            candidates = [d for d in devices if d.supports(self.sdk.camera_info.serial_number) and d.get_info(self.sdk.camera_info.serial_number)==options['serial']]
            if len(candidates)!=1: raise Failure('ownership')
            self.device = candidates[0]
            if options.get('recording'):
                self.recorder = self.sdk.recorder(options['recording']['path'], self.device, options['recording']['compression'])
                self.device = self.recorder
            sensors = self.device.query_sensors()
            if len(sensors)>16: raise Failure('capacity')
            if options['operation']=='inspect':
                index = integer(options['sensorIndex'],0,len(sensors)-1)
                available = sensors[index].get_stream_profiles()
                if len(available)>8192: raise Failure('capacity')
                offset, limit = integer(options['offset'],0,8192), integer(options['limit'],1,256)
                self.meta={'acquisition':self.acquisition,'sdkVersion':VERSION,'serial':options['serial'],'deviceInfo':info(self.device,self.sdk),'sensorCount':len(sensors),'sensorIndex':index,
                           'offset':offset,'total':len(available),'profiles':[
                               {'uniqueId':p.unique_id(),'nativeStream':enumeration(p.stream_type()),'nativeFormat':enumeration(p.format()),
                                'index':p.stream_index(),'fps':p.fps(),'selection':selection(p,index,self.sdk)} for p in available[offset:offset+limit]]}
                return
            if not 1<=len(self.selections)<=8: raise Failure('input')
            for s in self.selections:
                sensor = sensors[integer(s['sensorIndex'],0,len(sensors)-1)]
                available = sensor.get_stream_profiles()
                if len(available)>8192: raise Failure('capacity')
                matches = [p for p in available if selection(p,s['sensorIndex'],self.sdk)==s]
                if len(matches)!=1: raise Failure('unsupported')
                self.profiles.append(matches[0])
            if len(set(p.unique_id() for p in self.profiles))!=len(self.profiles): raise Failure('ownership')
            self.lookup = {p.unique_id():i for i,p in enumerate(self.profiles)}
            if any(i>=int(self.sdk.frame_metadata_value.count) for i in self.metadata_ids):raise Failure('unsupported')
            self.metadata_enums = [self.sdk.frame_metadata_value(i) for i in self.metadata_ids]
            extrinsics=[]
            for i,p in enumerate(self.profiles):
                for j,q in enumerate(self.profiles):
                    try:
                        e=p.get_extrinsics_to(q)
                        value={'rotation':list(e.rotation),'translation':list(e.translation)}
                    except Exception: value=None
                    extrinsics.append({'from':i,'to':j,'value':value})
            self.meta={'acquisition':self.acquisition,'sdkVersion':VERSION,'serial':options['serial'],'hostByteOrder':sys.byteorder,'deviceInfo':info(self.device,self.sdk),
                       'profiles':[profile_data(p,s) for p,s in zip(self.profiles,self.selections)],'extrinsics':extrinsics}
            def removed(event):
                try:
                    if event.was_removed(self.device):
                        with self.lock:
                            if not self.closed: self.fatal='device'
                except Exception:
                    with self.lock:
                        if not self.closed: self.fatal='device'
            self.context.set_devices_changed_callback(removed)
            self.removal_hook=True
            for index in dict.fromkeys(s['sensorIndex'] for s in self.selections):
                sensor=sensors[index]
                self.sensors[index] = sensor
                self.opened.append(sensor)  # Partial open still needs an owned cleanup attempt.
                sensor.open([p for p,s in zip(self.profiles,self.selections) if s['sensorIndex']==index])
                self.notified.append(sensor)
                sensor.set_notifications_callback(self.notification(index))
                self.started.append(sensor)
                sensor.start(self.accept)
                if self.fatal: raise Failure(self.fatal)
        except Exception as error:
            receipt=self.close()
            raise Failure(error.code if isinstance(error,Failure) else 'device', receipt)

    def append(self, record, size):
        if self.count>=self.max_records or self.bytes+size>self.max_bytes: raise Failure('capacity')
        record['sequence']=self.sequence
        self.sequence+=1
        self.records.append((record,size));self.count+=1;self.bytes+=size

    def notification(self, sensor):
        def callback(n):
            with self.lock:
                if self.closed or self.fatal: return
                try:
                    # Pinned binding's get_serialized_data method maps to severity;
                    # the serialized_data PROPERTY is correctly bound and authoritative.
                    r={'kind':'notification','sensorIndex':sensor,'timestamp':n.get_timestamp(),'category':enumeration(n.get_category()),
                       'severity':enumeration(n.get_severity()),'description':text(n.get_description(),8192),'serializedData':text(n.serialized_data,65536)}
                    self.append(r,1024+len(r['description'].encode('utf-16-le',errors='surrogatepass'))+len(r['serializedData'].encode('utf-16-le',errors='surrogatepass')))
                    self.last_notification=r
                except Exception as error: self.fatal=error.code if isinstance(error,Failure) else 'format'
        return callback

    def accept(self, frame):
        with self.lock:
            if self.closed or self.fatal: return
            try:
                p=frame.get_profile();index=self.lookup.get(p.unique_id())
                if index is None: raise Failure('ownership')
                selected=self.selections[index]
                if selection(p,selected['sensorIndex'],self.sdk)!=selected: raise Failure('ownership')
                size=frame.get_data_size()
                if type(size) is not int or size<=0:raise Failure('format')
                if size>self.frame_bytes:raise Failure('capacity')
                if self.count>=self.max_records or self.bytes+size+1024+len(self.metadata_ids)*1024>self.max_bytes: raise Failure('capacity')
                r={'profileIndex':index,'stream':selected['stream'],'format':selected['format'],
                   'frameNumber':frame.get_frame_number(),'timestamp':frame.get_timestamp(),'timestampDomain':enumeration(frame.get_frame_timestamp_domain()),'metadata':[]}
                for enum in self.metadata_enums:
                    supported=frame.supports_frame_metadata(enum)
                    r['metadata'].append({'id':int(enum),'name':str(enum),'supported':supported,'value':frame.get_frame_metadata(enum) if supported else None})
                if 'width'in selected:
                    if not frame.is_video_frame(): raise Failure('format')
                    v=frame.as_video_frame();width,height,stride,bits=v.get_width(),v.get_height(),v.get_stride_in_bytes(),v.get_bits_per_pixel()
                    if width!=selected['width'] or height!=selected['height'] or bits!=BPP[selected['format']]*8 or stride<width*BPP[selected['format']] or size!=height*stride: raise Failure('format')
                    r.update(kind='video',width=width,height=height,stride=stride,bitsPerPixel=bits,
                             depthUnits=frame.as_depth_frame().get_units() if selected['stream']=='depth' else None)
                else:
                    if not frame.is_motion_frame() or size!=12: raise Failure('format')
                    v=frame.as_motion_frame().get_motion_data()
                    r.update(kind='motion',xyz=[v.x,v.y,v.z],unit='m/s^2' if selected['stream']=='accel' else 'rad/s')
                r['bytes']=copy_frame_buffer(frame,size,self.frame_bytes)
                self.append(r,size+1024+len(self.metadata_ids)*1024)
            except Exception as error: self.fatal=error.code if isinstance(error,Failure) else (str(error) if isinstance(error,ValueError) and str(error) in ('capacity','format','backend-version') else 'format')

    def pull(self):
        with self.lock:
            if self.fatal: return {'fault':{'code':self.fatal,'notification':self.last_notification}}
            if not self.records:return None
            out=[];size=0
            while self.records and len(out)<self.batch:
                r,n=self.records[0]
                if out and size+n>self.batch_bytes:break
                self.records.popleft();out.append(r);size+=n;self.count-=1;self.bytes-=n
            return {'records':out}

    def close(self):
        with self.lock:
            if self.closed:return self.report
            self.closed=True
            self.records.clear();self.count=self.bytes=0
        stopped=closed=notifications=True
        for sensor in reversed(self.started):
            try:sensor.stop()
            except Exception:stopped=False
        for sensor in reversed(self.notified):
            try:sensor.set_notifications_callback(lambda _:None)
            except Exception:notifications=False
        if self.removal_hook:
            try:self.context.set_devices_changed_callback(lambda _:None)
            except Exception:notifications=False
        for sensor in reversed(self.opened):
            try:sensor.close()
            except Exception:closed=False
        self.started.clear();self.opened.clear();self.notified.clear();self.profiles.clear()
        self.sensors.clear()
        self.device=self.recorder=None
        if self.playback_loaded:
            try:self.context.unload_device(self.o['playback']['path'])
            except Exception:closed=False
        self.playback=None
        self.context=None
        self.report={'forced':not(stopped and closed and notifications),'sensorsStopped':stopped,'sensorsClosed':closed,'callbacksReleased':notifications}
        return self.report


def main(factory=Session):
    wire=os.fdopen(os.dup(1),'wb',buffering=0);os.dup2(2,1)
    if os.name=='nt':
        import ctypes,msvcrt
        f=ctypes.WinDLL('kernel32',use_last_error=True).SetStdHandle
        f.argtypes,f.restype=[ctypes.c_ulong,ctypes.c_void_p],ctypes.c_int
        if not f(0xfffffff5,msvcrt.get_osfhandle(2)):raise OSError('stdout redirect')
    pipe=os.fdopen(os.dup(0),'rb',buffering=0);session=commands=None
    try:
        first=read(pipe,67108864)
        if not first or first.get('method')!='init':raise Failure('input')
        options=first['args'];lease=integer(options['leaseMs'],1000,60000)
        session=factory(options);write(wire,{'id':first['id'],'value':session.meta},67108864)
        commands=queue.Queue(maxsize=1)
        def reader():
            try:
                while True:
                    r=read(pipe,67108864);commands.put(r)
                    if r is None or r.get('method')=='close':return
            except Exception:commands.put(None)
        threading.Thread(target=reader,daemon=True).start()
        while True:
            try:r=commands.get(timeout=lease/1000)
            except queue.Empty:raise Failure('device')
            if r is None:break
            if r.get('method')=='close':write(wire,{'id':r['id'],'value':session.close()},67108864);session=None;break
            if options['operation']!='connect':raise Failure('input')
            if r.get('method')=='control':
                args=r.get('args',{})
                if type(args) is not dict or set(args)!={'method','value'}:raise Failure('input')
                try:result=control(session,args['method'],args['value'],Failure,enumeration,text)
                except Rejected as e:result={'rejected':e.code}
            elif r.get('method')=='read' and r.get('args',{})=={}:result=session.pull()
            else:raise Failure('input')
            write(wire,{'id':r['id'],'value':result},67108864)
    except Exception as error:
        receipt=session.close() if session else getattr(error,'cleanup',None)
        session=None
        receipt=receipt or {'forced':False,'sensorsStopped':True,'sensorsClosed':True,'callbacksReleased':True}
        receipt['operationFailed']=True
        try:
            write(wire,{'type':'failed','error':{'code':error.code if isinstance(error,Failure) else 'device'}},67108864)
            r=commands.get() if commands else read(pipe,67108864)
            if r and r.get('method')=='close':write(wire,{'id':r['id'],'value':receipt},67108864)
        except Exception:pass
    finally:
        if session:session.close()


if __name__=='__main__':main()
