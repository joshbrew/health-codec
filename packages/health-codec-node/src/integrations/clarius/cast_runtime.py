"""One process owns all SDK calls/callback roots. Callbacks snapshot, never serialize/wait for JS.
Native SDK threads feed one bounded queue; one read demand removes one event.
"""
import ctypes as C
import ipaddress,threading,time
from collections import deque
from pathlib import Path
from cast_abi import ABI,Failure,integer,snapshot,STRUCTURES as S,Processed,Raw,Spectral,Ready,Imu,Freeze,Button,Progress,Error,Connect,Return

class Session:
    def __init__(self,options,api=None):
        self.o=options;self.api=None;self.closed=False;self.initialized=False;self.connect_attempted=False;self.report=None;self.callbacks=[]
        self.condition=threading.Condition();self.queue=deque();self.bytes=0;self.failure=None;self.on_failure=None;self.received=0;self.delivered=0;self.high_count=0;self.high_bytes=0;self.reserved_count=0;self.reserved_bytes=0
        try:
            self.api=api or ABI(options['libraryPath'],options['librarySha256'])
            defaults=self.api.lib.castDefaultInitParams()
            # The pinned default struct is zero initialized. This catches a
            # mismatched selected library without initializing graphics or a probe.
            if any(C.string_at(C.addressof(defaults),C.sizeof(defaults))):raise Failure('backend-version')
            if options['operation']=='inspect':self.result={'runtime':self.api.info(),'defaultInitZero':True};return
            for key,low,high in [('width',1,8192),('height',1,8192),('maxFrameBytes',1,33554432),('maxPositions',1,1024),('maxTextBytes',1,65536),('maxBufferedReadings',1,64),('maxBufferedBytes',1024,67108864),('readWaitMs',1,1000),('connectionTimeoutMs',1,60000),('disconnectTimeoutMs',1,10000)]:integer(options[key],low,high)
            ipaddress.ip_address(options['address']);integer(options['port'],1,65535)
            certificate=options['certificate'];store=options['storeDir']
            if not isinstance(certificate,str)or not certificate or '\x00'in certificate or len(certificate)>65536:raise Failure('input')
            if not isinstance(store,str)or not Path(store).is_absolute()or not Path(store).is_dir():raise Failure('input')
            self.params=defaults;self.store=store.encode('utf-8');self.params.storeDir=self.store;self.params.width=options['width'];self.params.height=options['height']
            specs=[('newProcessedImageFn',Processed,lambda data,info,n,pos:self.image('processed',data,info,n,pos)),('newRawImageFn',Raw,lambda data,info,n,pos:self.image('raw',data,info,n,pos)),('newSpectralImageFn',Spectral,lambda data,info:self.image('spectral',data,info)),('newImageReadyFn',Ready,lambda stream,timestamp,size:self.simple({'kind':'ready','stream':stream,'timestamp':self.big(timestamp),'size':integer(size,0,2147483647)})),('newImuDataFn',Imu,self.imu),('freezeFn',Freeze,lambda state:self.simple({'kind':'freeze','state':state})),('buttonFn',Button,lambda button,clicks:self.simple({'kind':'button','button':button,'clicks':clicks})),('progressFn',Progress,lambda progress:self.simple({'kind':'progress','progress':progress})),('errorFn',Error,self.error)]
            for name,ctype,fn in specs:
                cb=ctype(self.guard(fn));self.callbacks.append(cb);setattr(self.params,name,cb)
            self.initialized=True # Failed init may still own SDK resources.
            self.api.checked('castInit',C.byref(self.params))
            connected=threading.Event();self.connection=None
            def complete(imagePort,imuPort,swRevMatch):self.connection={'imagePort':imagePort,'imuPort':imuPort,'swRevMatch':swRevMatch};connected.set()
            self.connected_callback=Connect(complete);self.callbacks.append(self.connected_callback);self.connect_attempted=True
            self.api.checked('castConnect',options['address'].encode('ascii'),options['port'],certificate.encode('utf-8'),self.connected_callback)
            if not connected.wait(options['connectionTimeoutMs']/1000):raise Failure('deadline')
            if self.connection['swRevMatch']!=0:raise Failure('backend-version',self.connection['swRevMatch'])
            if not 1<=self.connection['imagePort']<=65535 or not 0<=self.connection['imuPort']<=65535:raise Failure('device')
            if int(self.api.lib.castIsConnected())!=1:raise Failure('device')
            if self.failure:raise self.failure
            self.result={'runtime':self.api.info(),'connection':self.connection,'defaultInitZero':True}
        except Exception as error:
            error.cleanup_report=self.close();raise

    @staticmethod
    def big(value):
        from health_wire import BigInt
        return BigInt(value)
    def guard(self,fn):
        def call(*args):
            try:
                if not self.closed and self.failure is None:fn(*args)
            except Exception as error:
                with self.condition:self.failure=error if isinstance(error,Failure)and error.code!='input'else Failure('format');notify=self.on_failure;self.condition.notify_all()
                if notify:notify()
        return call
    def set_failure_notifier(self,notify):
        with self.condition:self.on_failure=notify;failed=self.failure is not None
        if failed:notify()
    def raise_failure(self):
        with self.condition:
            if self.failure:raise self.failure
    def reserve(self,size):
        with self.condition:
            if self.closed or self.failure:raise Failure('closed')
            if len(self.queue)+self.reserved_count>=self.o['maxBufferedReadings']or self.bytes+self.reserved_bytes+size>self.o['maxBufferedBytes']:raise Failure('capacity')
            self.reserved_count+=1;self.reserved_bytes+=size
    def put(self,event,size):
        with self.condition:
            self.reserved_count-=1;self.reserved_bytes-=size
            if self.closed or self.failure:return
            self.queue.append((event,size));self.bytes+=size;self.received+=1;self.high_count=max(self.high_count,len(self.queue));self.high_bytes=max(self.high_bytes,self.bytes);self.condition.notify_all()
    def simple(self,event,size=256):
        self.reserve(size);self.put(event,size)
    def imu(self,pointer):
        if not pointer:raise Failure('format')
        self.reserve(256)
        try:event={'kind':'imu','position':snapshot(pointer.contents)}
        except Exception:
            with self.condition:self.reserved_count-=1;self.reserved_bytes-=256
            raise
        self.put(event,256)
    def error(self,pointer):
        if not pointer:raise Failure('format')
        data=bytearray()
        for i in range(self.o['maxTextBytes']+1):
            value=C.c_ubyte.from_address(pointer+i).value
            if value==0:break
            if i==self.o['maxTextBytes']:raise Failure('capacity')
            data.append(value)
        text=data.decode('utf-8','strict');self.simple({'kind':'error','message':text},128+len(text)*4)
    def image(self,kind,data,pointer,npos=0,positions=None):
        if not pointer:raise Failure('format')
        n=snapshot(pointer.contents);integer(npos,0,self.o['maxPositions'])
        if npos and not positions:raise Failure('format')
        if kind=='processed':
            integer(n['width'],0,2147483647);integer(n['height'],0,2147483647);integer(n['format'],0,3);size=integer(n['imageSize'],0,2147483647)
            if n['format']in(0,1):
                bpp=32 if n['format']==0 else 8
                if n['bitsPerPixel']!=bpp or size!=n['width']*n['height']*(bpp//8):raise Failure('format')
        else:
            integer(n['lines'],0,2147483647);integer(n['samples'],0,2147483647);bits=integer(n['bitsPerSample'],8,64)
            if bits%8:raise Failure('unsupported')
            jpeg=integer(n['jpeg'],0,2147483647)if kind=='raw'else 0;size=jpeg if jpeg else n['lines']*n['samples']*(bits//8)
        if size>self.o['maxFrameBytes']:raise Failure('capacity')
        if size and not data:raise Failure('format')
        retained=size+1024+npos*128;self.reserve(retained)
        try:
            event={'kind':kind,'info':n,'data':C.string_at(data,size)if size else b''}
            if kind!='spectral':event['positions']=[snapshot(positions[i])for i in range(npos)]
        except Exception:
            with self.condition:self.reserved_count-=1;self.reserved_bytes-=retained
            raise
        self.put(event,retained)
    def command(self,name):
        if self.closed:raise Failure('device')
        if name=='read':
            with self.condition:
                if not self.queue and not self.failure:self.condition.wait_for(lambda:self.queue or self.failure or self.closed,self.o['readWaitMs']/1000)
                if self.failure:raise self.failure
                if self.closed:raise Failure('device')
                if not self.queue:return None
                event,size=self.queue.popleft();self.bytes-=size;self.delivered+=1;return event
        if self.failure:raise self.failure
        if name=='status':
            connected=int(self.api.lib.castIsConnected())
            with self.condition:return {'received':self.received,'delivered':self.delivered,'retainedReadings':len(self.queue),'retainedBytes':self.bytes,'reservedReadings':self.reserved_count,'reservedBytes':self.reserved_bytes,'highReadings':self.high_count,'highBytes':self.high_bytes,'connected':connected}
        if name=='probeInfo':
            value=S['CusProbeInfo']();self.api.checked('castProbeInfo',C.byref(value));return snapshot(value)
        raise Failure('input')
    def close(self):
        if self.report is not None:return self.report
        self.closed=True
        with self.condition:self.queue.clear();self.bytes=0;self.condition.notify_all()
        disconnect=None;ack=None;destroy=None
        if self.api and self.connect_attempted:
            event=threading.Event();result=[]
            def done(status):result.append(status);event.set()
            self.disconnect_callback=Return(done);self.callbacks.append(self.disconnect_callback)
            try:
                disconnect=int(self.api.lib.castDisconnect(self.disconnect_callback))
                if disconnect==0 and event.wait(self.o['disconnectTimeoutMs']/1000):ack=result[0]
            except Exception:disconnect=-1
        if self.api and self.initialized:
            try:destroy=int(self.api.lib.castDestroy())
            except Exception:destroy=-1
        self.report={'disconnectStatus':disconnect,'disconnectCallbackStatus':ack,'destroyStatus':destroy,'forced':(self.connect_attempted and(disconnect!=0 or ack!=0))or(self.initialized and destroy!=0),'callbacksDetachedByDestroy':self.initialized and destroy==0,'retainedReadings':0,'retainedBytes':0}
        # Keep callback roots and library handles alive until process exit. An
        # uncertain native shutdown must never turn into a dangling callback.
        return self.report
