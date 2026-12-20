"""Foreground C1.13.1 acquisition: one C owner, cached handles, bounded callback FIFO."""
import ctypes as C
import math,threading,time
from probe import Session as Probe,SCHEMA,cbytes
from declaration_abi import Declarations,Failure,integer
from health_wire import Typed,BigInt
CALLBACK=C.CFUNCTYPE(None,C.c_void_p,C.c_double,C.c_void_p)
NULL_CALLBACK=CALLBACK()
class AcquisitionDeclarations(Declarations):
    def ctype(self,kind):
        if kind=='void':return None
        if kind=='cstring':return C.c_char_p
        if kind=='size_t':return C.c_size_t
        if kind=='sampleCallback':return CALLBACK
        if kind=='messageCallback':
            from management import MESSAGE_CALLBACK
            return MESSAGE_CALLBACK
        return super().ctype(kind)

def number(v,lo,hi):
    if type(v)not in (int,float)or not math.isfinite(v)or not lo<=v<=hi:raise Failure('input')
    return v
def ascii_text(v,empty=False):
    if type(v)is not str or not(int(not empty)<=len(v)<=256)or any(ord(c)<32 or ord(c)>126 for c in v):raise Failure('input')
    return v.encode('ascii')

class Session:
    def __init__(self,o,library=None):
        self.api=None;self.handle=None;self.callback=None;self.callback_attempted=False;self.started=False;self.closed=False
        self.errors=[];self.fault=None;self.overflowed=False;self.count=0;self.head=0;self.high_water=0;self.callbacks=0;self.sequence=0;self.text_bytes=0;self.management=None
        try:self.initialize(o,library)
        except Exception as error:
            error.cleanup_report=self.close();raise
    def initialize(self,o,library):
        required={'operation','libraryPath','librarySha256','expectedApiVersion','leaseMs','source','port','expectedSerial','expectedSampleRateHz','expectedFilterMode','montage','reference','autoswap','signalBufferSeconds','impedanceBufferSeconds','queueSamples','batchSamples','firstDataTimeoutMs','maxValues','maxRetainedBytes'}
        manage=type(o)is dict and o.get('operation')=='manage'
        if manage:
            required={'operation','libraryPath','librarySha256','expectedApiVersion','leaseMs','source','port','expectedSerial','maxLogRecords','maxLogBytes'}
        if type(o)is not dict or set(o)!=required or o['operation']not in ('init','manage'):raise Failure('input')
        if o['expectedApiVersion']!='1.13.1':raise Failure('backend-version')
        self.port=ascii_text(o['port']);integer(o['expectedSerial'],0,0xffffffff)
        if not manage:
            montage=ascii_text(o['montage']);reference=ascii_text(o['reference'],True)
            if type(o['autoswap'])is not bool:raise Failure('input')
            integer(o['expectedFilterMode'],-2147483648,2147483647);number(o['expectedSampleRateHz'],0.000001,1000000)
            number(o['signalBufferSeconds'],0.001,60);number(o['impedanceBufferSeconds'],0.001,60)
            self.capacity=integer(o['queueSamples'],1,4096);self.batch=integer(o['batchSamples'],1,self.capacity)
            integer(o['firstDataTimeoutMs'],1,120000)
        identity=o['source']
        if type(identity)is not dict or set(identity)!={'targetUserId','connectionId','deviceId','transport'}:raise Failure('input')
        for value in identity.values():
            if type(value)is not str or not 1<=len(value)<=256 or any(ord(c)<32 or ord(c)==127 for c in value):raise Failure('input')
        self.source=dict(identity)
        if manage:
            from management import Management
            self.management=Management(self,o)
        probe=Probe({k:o[k]for k in ['libraryPath','librarySha256','expectedApiVersion','leaseMs']}|{'operation':'inspect'},library)
        self.api=probe.api;self.api.declarations=AcquisitionDeclarations(SCHEMA);self.api.bind(SCHEMA['acquisitionFunctions'])
        if manage:self.api.bind(SCHEMA['managementFunctions'])
        self.owner=threading.get_ident();self.handle=self.call('DSI_Headset_New',None)
        if not self.handle:raise Failure('device')
        if manage:self.management.attach()
        self.call('DSI_Headset_Connect',self.handle,self.port)
        serial=self.call('DSI_Headset_GetSerialNumber',self.handle)
        if self.call('DSI_Headset_IsConnected',self.handle)==0 or serial!=o['expectedSerial']:raise Failure('ownership')
        if manage:
            self.serial=serial;metadata=self.refresh()
            self.result={'runtime':probe.result,'metadata':metadata,'boundAcquisitionExports':list(SCHEMA['acquisitionFunctions']),'boundManagementExports':list(SCHEMA['managementFunctions'])}
            return
        if self.call('DSI_Headset_GetSamplingRate',self.handle)!=o['expectedSampleRateHz']or self.call('DSI_Headset_GetFilterMode',self.handle)!=o['expectedFilterMode']:raise Failure('metadata')
        self.call('DSI_Headset_ChooseChannels',self.handle,montage,reference,int(o['autoswap']))
        n=integer(self.call('DSI_Headset_GetNumberOfChannels',self.handle),1,256);m=integer(self.call('DSI_Headset_GetNumberOfSources',self.handle),0,256)
        if n+m>256:raise Failure('capacity')
        self.channels=[self.call('DSI_Headset_GetChannelByIndex',self.handle,i)for i in range(n)]
        self.sources=[self.call('DSI_Headset_GetSourceByIndex',self.handle,i)for i in range(m)]
        if any(not h for h in self.channels+self.sources):raise Failure('metadata')
        self.width=n+m+1
        if self.capacity*self.width>524288 or self.batch*self.width>integer(o['maxValues'],1,524288)or self.batch*self.width*16>integer(o['maxRetainedBytes'],1024,67108864):raise Failure('capacity')
        # A duration/rate/row request budget,not a vendor heap-size claim.
        if (math.ceil(o['expectedSampleRateHz']*o['signalBufferSeconds'])+math.ceil(o['expectedSampleRateHz']*o['impedanceBufferSeconds']))*(n+m)>1048576:raise Failure('capacity')
        self.storage=(C.c_double*(self.capacity*self.width))()
        self.call('DSI_Headset_ReallocateBuffers',self.handle,o['signalBufferSeconds'],o['impedanceBufferSeconds'])
        self.call('DSI_Headset_FlushBuffers',self.handle)
        self.metadata=self.describe(serial)
        if self.metadata['sampleRateHz']!=o['expectedSampleRateHz']or self.metadata['filterMode']!=o['expectedFilterMode']:raise Failure('metadata')
        self.channel_signal=self.api.lib.DSI_Channel_GetSignal;self.source_signal=self.api.lib.DSI_Source_GetSignal
        self.callback=CALLBACK(self.on_sample);self.callback_attempted=True
        self.call('DSI_Headset_SetSampleCallback',self.handle,self.callback,None)
        self.started=True;self.call('DSI_Headset_StartDataAcquisition',self.handle)
        deadline=time.monotonic()+o['firstDataTimeoutMs']/1000;delay=0.001
        while not self.count:
            self.pump()
            if self.count:break
            if time.monotonic()>=deadline:raise Failure('deadline')
            time.sleep(delay);delay=min(0.02,delay*2)
        self.metadata['acquisitionMode']=self.call('DSI_Headset_GetDataAcquisitionMode',self.handle)
        self.result={'runtime':probe.result,'metadata':self.metadata,'boundAcquisitionExports':list(SCHEMA['acquisitionFunctions'])}
    def refresh(self):
        self.text_bytes=0
        n=integer(self.call('DSI_Headset_GetNumberOfChannels',self.handle),0,256);m=integer(self.call('DSI_Headset_GetNumberOfSources',self.handle),0,256)
        if n+m>256:raise Failure('capacity')
        self.channels=[self.call('DSI_Headset_GetChannelByIndex',self.handle,i)for i in range(n)]
        self.sources=[self.call('DSI_Headset_GetSourceByIndex',self.handle,i)for i in range(m)]
        if any(not h for h in self.channels+self.sources):raise Failure('metadata')
        if self.call('DSI_Headset_GetSerialNumber',self.handle)!=self.serial:raise Failure('ownership')
        self.metadata=self.describe(self.serial);return self.metadata
    def native_error(self,operation):
        raw=cbytes(self.api.lib.DSI_Error(),4096)
        if raw:
            # Copy before clearing global SDK error storage; cleanup can then
            # distinguish subsequent detach/stop/disconnect/delete failures.
            self.api.lib.DSI_ClearError()
            self.errors.append({'operation':operation,'bytes':raw})
            raise Failure('device')
    def call(self,name,*args):
        result=getattr(self.api.lib,name)(*args);self.native_error(name);return result
    def text(self,name,handle,maximum=1024,budget=True):
        raw=cbytes(self.call(name,handle),maximum)
        if raw is not None and budget:
            self.text_bytes+=len(raw)
            if self.text_bytes>262144:raise Failure('capacity')
        try:decoded=raw.decode('utf-8')if raw is not None else None
        except UnicodeDecodeError:decoded=None
        return {'bytes':raw,'utf8':decoded}
    def describe(self,serial):
        h=self.handle
        out={'profile':'dsi-c-api-1.13.1-signal','apiVersion':'1.13.1','source':self.source,'serialNumber':serial,'clock':'sdk-callback-packet-seconds-origin-unverified'}
        for field,name in [('port','Port'),('firmware','FirmwareRevision'),('info','InfoString'),('montage','MontageString'),('reference','ReferenceString'),('factoryReference','FactoryReferenceString')]:out[field]=self.text('DSI_Headset_Get'+name,h,16384 if field=='info' else 1024)
        for field,name in [('sampleRateHz','SamplingRate'),('sensorCount','SensorCount'),('filterMode','FilterMode'),('acquisitionMode','DataAcquisitionMode'),('impedanceDriverMode','ImpedanceDriverMode'),('analogResetMode','AnalogResetMode')]:out[field]=self.call('DSI_Headset_Get'+name,h)
        out['channels']=[{'channelIndex':i,'name':self.text('DSI_Channel_GetName',c),'expression':self.text('DSI_Channel_GetString',c),'isReferentialEeg':self.call('DSI_Channel_IsReferentialEEG',c),'isTrigger':self.call('DSI_Channel_IsTrigger',c)}for i,c in enumerate(self.channels)]
        out['sources']=[]
        for i,s in enumerate(self.sources):
            row={'sourceIndex':i,'name':self.text('DSI_Source_GetName',s),'gain':self.call('DSI_Source_GetGain',s),'dcOffset':self.call('DSI_Source_GetDCOffset',s)}
            for field,name in [('isTrigger','IsTrigger'),('isSensor','IsSensor'),('isReferentialEeg','IsReferentialEEG'),('isFactoryReference','IsFactoryReference'),('isCommonModeSignal','IsCommonModeSignal')]:row[field]=self.call('DSI_Source_'+name,s)
            out['sources'].append(row)
        return out
    def on_sample(self,handle,packet_time,user_data):
        # Exceptions must never unwind through a C callback. A latched fault
        # prevents publication and is raised on the owning foreground stack.
        if self.closed or self.fault:return
        try:
            if threading.get_ident()!=self.owner or handle!=self.handle or user_data is not None:raise Failure('ownership')
            if not math.isfinite(packet_time):raise Failure('format')
            self.callbacks+=1
            if self.count==self.capacity:self.overflowed=True;raise Failure('capacity')
            at=((self.head+self.count)%self.capacity)*self.width
            for c in self.channels:self.storage[at]=self.channel_signal(c);at+=1
            for s in self.sources:self.storage[at]=self.source_signal(s);at+=1
            self.storage[at]=packet_time;self.native_error('sample-getters')
            self.count+=1;self.high_water=max(self.high_water,self.count)
        except Exception as e:self.fault=e if isinstance(e,Failure)else Failure('device')
    def pump(self):
        self.call('DSI_Headset_Idle',self.handle,0.0)
        if self.fault:raise self.fault
    def read(self):
        if self.closed:raise Failure('closed')
        if not self.count:self.pump()
        if not self.count:return None
        n=min(self.batch,self.count);out=(C.c_double*(n*self.width))();first=min(n,self.capacity-self.head);size=first*self.width*8
        C.memmove(out,C.byref(self.storage,self.head*self.width*8),size)
        if first<n:C.memmove(C.byref(out,size),self.storage,(n-first)*self.width*8)
        self.head=(self.head+n)%self.capacity;self.count-=n
        v={'source':self.source,'sequence':self.sequence,'receivedTimeNs':BigInt(time.monotonic_ns()),'sampleCount':n,'samples':Typed('f64',C.string_at(out,C.sizeof(out))),
          'queue':{'bufferedSamples':self.count,'capacitySamples':self.capacity,'highWaterSamples':self.high_water,'observedCallbacks':BigInt(self.callbacks),'overflowed':False}}
        self.sequence=integer(self.sequence+1,0,9007199254740991);return v
    def command(self,name,args=None):
        if self.closed:raise Failure('closed')
        if self.management and name!='getStatus':return self.management.command(name,{}if args is None else args)
        if name=='read':return self.read()
        if name!='getStatus':raise Failure('input')
        out={'isConnected':self.call('DSI_Headset_IsConnected',self.handle),'secondsSinceConnection':self.call('DSI_Headset_SecondsSinceConnection',self.handle),
          'bufferedSamples':BigInt(self.call('DSI_Headset_GetNumberOfBufferedSamples',self.handle)),'overflowedSamples':BigInt(self.call('DSI_Headset_GetNumberOfOverflowedSamples',self.handle)),'channels':[]}
        for i,c in enumerate(self.channels):out['channels'].append({'channelIndex':i,'capacitySamples':BigInt(self.call('DSI_Channel_GetBufferCapacity',c)),'bufferedSamples':BigInt(self.call('DSI_Channel_GetNumberOfBufferedSamples',c)),'overflowedSamples':BigInt(self.call('DSI_Channel_GetNumberOfOverflowedSamples',c))})
        return out
    def close(self):
        if self.closed:return self.close_result
        self.closed=True;report={'deviceOpened':bool(self.handle),'callbackDetached':not self.callback_attempted,'acquisitionStopAttempted':self.started,'acquisitionStopAcknowledged':not self.started,'disconnected':not bool(self.handle),'handleClosed':not bool(self.handle),'hostOverflowed':self.overflowed,'observedCallbacks':BigInt(self.callbacks),'highWaterSamples':self.high_water,'errors':self.errors,'standaloneRecordingStopped':False}
        if self.management:report.update(self.management.close())
        if self.handle:
            def attempt(key,name,*args):
                try:self.call(name,*args);report[key]=True
                except Exception:report[key]=False
            if self.callback_attempted:attempt('callbackDetached','DSI_Headset_SetSampleCallback',self.handle,NULL_CALLBACK,None)
            if self.started:attempt('acquisitionStopAcknowledged','DSI_Headset_StopDataAcquisition',self.handle)
            attempt('disconnected','DSI_Headset_Disconnect',self.handle)
            attempt('handleClosed','DSI_Headset_Delete',self.handle)
        self.count=0;self.storage=None;self.close_result=report
        # Keep callback/library objects alive until actual process exit,including
        # an unconfirmed detach/delete. No manual DLL unload or close retry.
        return report
