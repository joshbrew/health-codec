"""Shared Orbbec lifecycle. Explicit backend contract,main SDK thread,owned callbacks,
one bounded fail-closed deque and the existing canonical health-wire process.
No vendor code/backend,frame pixel loop,implicit filter or pipeline defaults.
"""
from collections import deque
import os
from pathlib import Path
import queue
import sys
import threading

sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'transports'/'process'/'python'))
from health_wire import read,write
sys.path.insert(0,str(Path(__file__).resolve().parent))
import buffers
from controls import control,Rejected

STREAMS={'depth':'DEPTH','color':'COLOR','colorLeft':'LEFT_COLOR','colorRight':'RIGHT_COLOR','infrared':'IR','infraredLeft':'LEFT_IR','infraredRight':'RIGHT_IR','accel':'ACCEL','gyro':'GYRO'}
FORMATS={'Y16':2,'Z16':2,'Y8':1,'RGB':3,'BGR':3,'RGBA':4,'BGRA':4,'ACCEL':None,'GYRO':None}


class Failure(Exception):
    def __init__(self,code,cleanup=None):self.code,self.cleanup=code,cleanup


def integer(v,low,high):
    if type(v) is not int or not low<=v<=high:raise Failure('format')
    return v


def text(v,maximum=4096):
    if type(v) is not str or len(v.encode('utf-16-le',errors='surrogatepass'))>maximum*2:raise Failure('capacity')
    return v


def enum(v):return {'id':int(v),'name':str(v)}


def device_info(device):
    info=device.get_device_info()
    return {'name':text(info.get_name()),'serial':text(info.get_serial_number(),256),'uid':text(info.get_uid(),256),
            'connectionType':text(info.get_connection_type(),256),'pid':info.get_pid(),'vid':info.get_vid()}


def selection(p,index,sdk):
    stream=next((s for s,n in STREAMS.items() if p.get_type()==getattr(sdk.OBStreamType,n+'_STREAM',None)),None)
    fmt=next((f for f in FORMATS if p.get_format()==getattr(sdk.OBFormat,f,None)),None)
    if stream is None or fmt is None:return None
    out={'sensorIndex':index,'stream':stream,'format':fmt}
    if stream in ('accel','gyro'):
        if fmt!=('ACCEL' if stream=='accel' else 'GYRO'):return None
        method='accel' if stream=='accel' else 'gyro'
        if not getattr(p,'is_'+method+'_stream_profile')():return None
        v=getattr(p,'as_'+method+'_stream_profile')()
        rate,scale=int(v.get_sample_rate()),int(v.get_full_scale_range())
        if not 1<=rate<=65535 or not 1<=scale<=65535:return None
        return {**out,'sampleRate':rate,'fullScaleRange':scale}
    if fmt not in FORMATS or FORMATS[fmt] is None or (stream=='depth' and fmt not in ('Y16','Z16')) or not p.is_video_stream_profile():return None
    v=p.as_video_stream_profile();w,h,fps=v.get_width(),v.get_height(),v.get_fps()
    if not 1<=w<=8192 or not 1<=h<=8192 or not 1<=fps<=4000:return None
    return {**out,'width':w,'height':h,'fps':fps}


def native_array(value):
    # Pinned calibration properties return NumPy arrays;tolist converts their
    # scalar elements into canonical Python numbers without a NumPy import here.
    return value.tolist() if callable(getattr(value,'tolist',None)) else list(value)


def profile_data(p,s,sensor,backend):
    video=motion=None
    if 'width' in s:
        v=p.as_video_stream_profile();intrinsic=distortion=None
        try:
            x=v.get_intrinsic();intrinsic={k:getattr(x,k) for k in ('width','height','fx','fy','cx','cy')}
        except Exception:pass
        try:
            x=v.get_distortion();distortion={k:getattr(x,k) for k in ('k1','k2','k3','k4','k5','k6','p1','p2')};distortion['model']=enum(x.model) if backend.distortion_model else None
        except Exception:pass
        video={'intrinsic':intrinsic,'distortion':distortion}
    else:
        try:
            v=getattr(p,'as_'+s['stream']+'_stream_profile')().get_intrinsic()
            motion={'noiseDensity':v.noise_density,'randomWalk':v.random_walk,'referenceTemperature':v.reference_temp,
                    'bias':native_array(v.bias),'gravity':native_array(v.gravity) if s['stream']=='accel' else None,
                    'scaleMisalignment':native_array(v.scale_misalignment),'temperatureSlope':native_array(v.temp_slope)}
        except Exception:pass
    return {'selection':s,'nativeStream':enum(p.get_type()),'nativeFormat':enum(p.get_format()),'nativeSensor':enum(sensor.get_type()),'video':video,'motion':motion}


class Session:
    def __init__(self,options,backend,sdk=None):
        if not buffers.SUPPORTED:raise Failure('backend-version')
        self.backend=backend
        if options['sdk']!=backend.name:raise Failure('backend-version')
        self.sdk,self.o=sdk or backend.load(options,Failure),options
        self.lock,self.records=threading.Lock(),deque()
        self.closed=self.removed=False
        self.fatal=self.report=None
        self.started=[];self.sensors={};self.profiles=[]
        self.context=self.device=None;self.change_id=None;self.state_hook=False
        self.recorder=self.playback=None;self.playback_hook=False
        self.acquisition="playback" if options.get("playback") else "recording" if options.get("recording") else "live"
        self.count=self.bytes=self.sequence=0
        self.selections=options.get('streams',[])
        self.max_records=integer(options.get('maxBufferedRecords',128),1,8192)
        self.max_bytes=integer(options.get('maxBufferedBytes',16777216),4096,134217728)
        self.max_frame=integer(options.get('maxFrameBytes',8388608),1,33554432)
        self.batch=integer(options.get('batchRecords',16),1,32)
        self.batch_bytes=integer(options.get('batchBytes',4194304),4096,33554432)
        self.metadata_ids=options.get('metadata',[])
        self.raw_metadata=options.get('rawMetadata',False)
        try:
            if options.get('playback'):
                self.playback=self.device=self.sdk.PlaybackDevice(options['playback']['path'])
                self.playback.pause();self.playback.set_playback_rate(options['playback']['rate'])
                start=integer(options['playback']['startMs'],0,9223372036854)
                duration=integer(self.playback.get_duration(),0,2**64-1)
                if start>duration:raise Failure('input')
                if start:
                    self.playback.seek(start)
                    observed=integer(self.playback.get_position(),0,2**64-1)
                    if observed<start or observed>duration:raise Failure('device')
                info_data=device_info(self.device)
            else:
                self.context=self.sdk.Context(options['configPath']) if options.get('configPath') else self.sdk.Context()
                self.context.enable_net_device_enumeration(options['networkDevices'])
                if options.get('network'):
                    network=options['network']
                    self.device=self.backend.open_network(self.context,network,self.sdk)
                    info_data=device_info(self.device)
                else:
                    devices=self.context.query_devices();count=integer(devices.get_count(),0,64)
                    if options['operation']=='discover':
                        self.meta={**self.backend.versions(),'devices':[self.backend.listed(devices,i,text) for i in range(count)]};return
                    indexes=[i for i in range(count) if devices.get_device_serial_number_by_index(i)==options['serial']]
                    if len(indexes)!=1:raise Failure('ownership')
                    info_data=self.backend.listed(devices,indexes[0],text)
                    self.device=self.backend.open_device(devices,indexes[0],self.sdk)
            opened_info=self.device.get_device_info()
            if opened_info.get_serial_number()!=options['serial'] or opened_info.get_uid()!=info_data['uid']:raise Failure('ownership')
            info_data=device_info(self.device)
            sensor_list=self.device.get_sensor_list();sensor_count=integer(sensor_list.get_count(),1,16)
            if options['operation']=='inspect':
                i=integer(options['sensorIndex'],0,sensor_count-1);sensor=sensor_list.get_sensor_by_index(i);available=sensor.get_stream_profile_list()
                total=integer(available.get_count(),0,8192);offset,limit=integer(options['offset'],0,8192),integer(options['limit'],1,256)
                profiles=[]
                for n in range(offset,min(total,offset+limit)):
                    p=available.get_stream_profile_by_index(n);profiles.append({'nativeStream':enum(p.get_type()),'nativeFormat':enum(p.get_format()),'selection':selection(p,i,self.sdk)})
                self.meta={**self.backend.versions(),'acquisition':self.acquisition,'device':info_data,'sensorCount':sensor_count,'sensorIndex':i,'nativeSensor':enum(sensor.get_type()),'offset':offset,'total':total,'profiles':profiles};return
            if not 1<=len(self.selections)<=8 or len(set(s['sensorIndex'] for s in self.selections))!=len(self.selections):raise Failure('input')
            for s in self.selections:
                i=integer(s['sensorIndex'],0,sensor_count-1);sensor=sensor_list.get_sensor_by_index(i);available=sensor.get_stream_profile_list()
                total=integer(available.get_count(),0,8192);matches=[]
                for n in range(total):
                    p=available.get_stream_profile_by_index(n)
                    if selection(p,i,self.sdk)==s:matches.append(p)
                if len(matches)!=1:raise Failure('unsupported')
                self.sensors[i]=sensor;self.profiles.append(matches[0])
            valid={int(v) for k,v in self.sdk.OBFrameMetadataType.__members__.items() if k!='COUNT' and not k.endswith('_COUNT')}
            if len(self.metadata_ids)>64 or len(set(self.metadata_ids))!=len(self.metadata_ids) or any(type(i) is not int or i not in valid for i in self.metadata_ids):raise Failure('unsupported')
            self.metadata_enums=[self.sdk.OBFrameMetadataType(i) for i in self.metadata_ids]
            extrinsics=[]
            for i,p in enumerate(self.profiles):
                for j,q in enumerate(self.profiles):
                    try:
                        x=p.get_extrinsic_to(q) if self.backend.extrinsics else None
                        if x is None:raise ValueError('unavailable')
                        value={'rotation':native_array(x.rot),'translationMm':native_array(x.transform)}
                    except Exception:value=None
                    extrinsics.append({'from':i,'to':j,'value':value})
            if options.get('recording'):
                self.recorder=self.sdk.RecordDevice(self.device,options['recording']['path'],options['recording']['compression'])
            info=self.device.get_device_info()
            self.meta={**self.backend.versions(),'acquisition':self.acquisition,'hostByteOrder':sys.byteorder,'device':info_data,'firmwareVersion':text(info.get_firmware_version()),'hardwareVersion':text(info.get_hardware_version()),'state':self.device.get_device_state(),
                       'profiles':[profile_data(p,s,self.sensors[s['sensorIndex']],self.backend) for p,s in zip(self.profiles,self.selections)],'extrinsics':extrinsics}
            def changed(removed,added):
                try:
                    count=integer(removed.get_count(),0,64)
                    if any(removed.get_device_serial_number_by_index(i)==options['serial'] for i in range(count)):
                        with self.lock:
                            if not self.closed:self.fatal='device'
                except Exception:
                    with self.lock:
                        if not self.closed:self.fatal='device'
            if self.context is not None:self.change_id=self.backend.watch(self.context,changed)
            if self.playback is not None:
                self.playback_hook=True
                self.playback.set_playback_status_change_callback(self.playback_event)
            self.state_hook=True;self.device.set_device_state_changed_callback(self.state)
            for i,(p,s) in enumerate(zip(self.profiles,self.selections)):
                sensor=self.sensors[s['sensorIndex']];self.started.append(sensor)
                sensor.start(p,lambda frame,index=i:self.accept(frame,index))
                if self.fatal:raise Failure(self.fatal)
        except Exception as e:
            r=self.close();raise Failure(e.code if isinstance(e,Failure) else 'device',r)

    def append(self,r,n):
        if self.count>=self.max_records or self.bytes+n>self.max_bytes:raise Failure('capacity')
        r['sequence']=self.sequence;self.sequence+=1;self.count+=1;self.bytes+=n;self.records.append((r,n))

    def playback_event(self,status):
        with self.lock:
            if self.closed or self.fatal:return
            try:self.append({'kind':'playback','status':enum(status)},1024)
            except Exception as e:self.fatal=e.code if isinstance(e,Failure) else 'format'

    def state(self,state,message):
        with self.lock:
            if self.closed or self.fatal:return
            try:
                message=text(message,8192)
                self.append({'kind':'state','state':state,'message':message},1024+len(message.encode('utf-16-le',errors='surrogatepass')))
            except Exception as e:self.fatal=e.code if isinstance(e,Failure) else 'format'

    def accept(self,frame,index):
        with self.lock:
            if self.closed or self.fatal:return
            try:
                s=self.selections[index]
                if (self.backend.frame_profile and selection(frame.get_stream_profile(),s['sensorIndex'],self.sdk)!=s) or frame.get_format()!=getattr(self.sdk.OBFormat,s['format']) or frame.get_type()!=getattr(self.sdk.OBFrameType,STREAMS[s['stream']]+'_FRAME'):raise Failure('ownership')
                size=frame.get_data_size()
                if type(size) is not int or size<=0:raise Failure('format')
                if size>self.max_frame:raise Failure('capacity')
                overhead=1024+len(self.metadata_enums)*1024
                # Reserve maximum optional metadata before allocating any native snapshot.
                if self.count>=self.max_records or self.bytes+size+overhead>self.max_bytes:raise Failure('capacity')
                r={'profileIndex':index,'stream':s['stream'],'format':s['format'],'nativeFrameType':enum(frame.get_type()),'frameIndex':frame.get_index(),
                   'deviceTimestampUs':frame.get_timestamp_us(),'systemTimestampUs':frame.get_system_timestamp_us(),'globalTimestampUs':frame.get_global_timestamp_us(),'metadata':[]}
                for key in self.metadata_enums:
                    supported=frame.has_metadata(key);r['metadata'].append({'id':int(key),'name':str(key),'supported':supported,'value':frame.get_metadata_value(key) if supported else None})
                if 'width' in s:
                    v=frame.as_video_frame()
                    if v.get_width()!=s['width'] or v.get_height()!=s['height'] or size<s['width']*s['height']*FORMATS[s['format']]:raise Failure('format')
                    raw=None
                    if self.raw_metadata:
                        n=integer(v.get_metadata_size(),0,4294967295)
                        if n>65536:raise Failure('capacity')
                        if self.bytes+size+overhead+n>self.max_bytes:raise Failure('capacity')
                        if n:
                            raw=bytes(memoryview(v.get_metadata()))
                            if len(raw)!=n:raise Failure('format')
                        else:raw=b''
                        overhead+=n
                    r.update(kind='video',dataSource=enum(frame.as_ir_frame().get_data_source()) if self.backend.ir_source and s['stream'] in ('infrared','infraredLeft','infraredRight') else None,width=v.get_width(),height=v.get_height(),pixelType=enum(v.get_pixel_type()) if self.backend.pixel_type else None,availableBits=v.get_pixel_available_bit_size(),strideBytes=None,rawMetadata=raw,
                             depthScaleMm=frame.as_depth_frame().get_depth_scale() if s['stream']=='depth' else None)
                else:
                    v=getattr(frame,'as_'+s['stream']+'_frame')()
                    r.update(kind='motion',xyz=[v.get_x(),v.get_y(),v.get_z()],temperatureCelsius=v.get_temperature(),unit='sdk-native')
                r['bytes']=buffers.copy_frame(frame,size,self.max_frame)
                self.append(r,size+overhead)
            except Exception as e:self.fatal=e.code if isinstance(e,Failure) else (str(e) if isinstance(e,ValueError) and str(e) in ('capacity','format') else 'format')

    def pull(self):
        with self.lock:
            if self.fatal:return {'fault':{'code':self.fatal}}
            if not self.records:return None
            out=[];size=0
            while self.records and len(out)<self.batch:
                r,n=self.records[0]
                if out and size+n>self.batch_bytes:break
                self.records.popleft();self.count-=1;self.bytes-=n;out.append(r);size+=n
            return {'records':out}

    def close(self):
        with self.lock:
            if self.closed:return self.report
            self.closed=True;self.records.clear();self.count=self.bytes=0
        stopped=callbacks=True
        # SDK stop releases the GIL;never hold the callback lock while stopping.
        for sensor in reversed(self.started):
            try:sensor.stop()
            except Exception:stopped=False
        self.recorder=None
        if self.playback_hook:
            try:self.playback.set_playback_status_change_callback(lambda _:None)
            except Exception:callbacks=False
        if self.state_hook:
            try:self.device.set_device_state_changed_callback(lambda *_:None)
            except Exception:callbacks=False
        if self.change_id is not None:
            try:self.backend.unwatch(self.context,self.change_id)
            except Exception:callbacks=False
        self.started.clear();self.sensors.clear();self.profiles.clear();self.device=self.playback=self.context=None
        self.report={'forced':not(stopped and callbacks),'sensorsStopped':stopped,'callbacksReleased':callbacks,'referencesReleased':True,'operationFailed':self.fatal is not None,'failureCode':self.fatal};return self.report


def main(factory):
    wire=os.fdopen(os.dup(1),'wb',buffering=0);os.dup2(2,1)
    if os.name=='nt':
        import ctypes,msvcrt
        f=ctypes.WinDLL('kernel32',use_last_error=True).SetStdHandle;f.argtypes,f.restype=[ctypes.c_ulong,ctypes.c_void_p],ctypes.c_int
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
                try:result=control(session,args['method'],args['value'],Failure,enum,text)
                except Rejected as e:result={'rejected':e.code}
            elif r.get('method')=='read' and r.get('args',{})=={}:result=session.pull()
            else:raise Failure('input')
            write(wire,{'id':r['id'],'value':result},67108864)
    except Exception as e:
        receipt=session.close() if session else getattr(e,'cleanup',None);session=None
        receipt=receipt or {'forced':False,'sensorsStopped':True,'callbacksReleased':True,'referencesReleased':True}
        receipt['operationFailed']=True
        receipt['failureCode']=e.code if isinstance(e,Failure) else 'device'
        try:
            write(wire,{'type':'failed','error':{'code':e.code if isinstance(e,Failure) else 'device'}},67108864)
            r=commands.get() if commands else read(pipe,67108864)
            if r and r.get('method')=='close':write(wire,{'id':r['id'],'value':receipt},67108864)
        except Exception:pass
    finally:
        if session:session.close()

