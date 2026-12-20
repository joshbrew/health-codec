"""APEX main-thread owner over hash-pinned C declarations;no vendor SDK import."""
import ctypes as C,sys,time
from pathlib import Path
from apex_abi import ABI,Failure,integer,STRUCTURES as S,snapshot
sys.path.insert(0,str(Path(__file__).resolve().parents[3]/'transports'/'process'/'python'))
from health_wire import Typed,BigInt
class Session:
    def __init__(self,o,api=None):
        self.o=o;self.api=api or ABI(o['libraryPath'],o['librarySha256']);self.handle=C.c_void_p();self.closed=False;self.report=None;self.start_attempted=False;self.first=None;self.sequence=0;self.native_reads=self.delivered=self.empty_reads=self.allocated_values=0
        self.management=None
        try:
            if o['operation']=='inspect':self.result=self.runtime();return
            if o['interface']not in (1,6):raise Failure('input')
            self.discovery=self.discover()
            if o['operation']=='discover':self.result={'runtime':self.runtime(),**self.discovery};return
            integer(o['deviceId'],0,65534);integer(o['expectedSerial'],0,0xffffffff)
            found=[d for d in self.discovery['devices']if d['TMSiDeviceID']==o['deviceId']and d['SerialNumberDataRecorder']==o['expectedSerial']]
            if len(found)!=1:raise Failure('ownership')
            dongle=65535
            if o['operation']=='pair':
                if o['interface']!=6:raise Failure('input')
                dongle=integer(o['dongleId'],0,65534);serial=integer(o['expectedDongleSerial'],0,0xffffffff)
                ports=[d for d in self.discovery['dongles']if d['TMSiDongleID']==dongle and d['SerialNumber']==serial]
                if len(ports)!=1:raise Failure('ownership')
                self.api.enable_controls(['TMSiPairDevice']);self.api.checked('TMSiPairDevice',dongle,o['deviceId'])
                self.result={'runtime':self.runtime(),'device':found[0],'dongle':ports[0],'nativeStatus':0};return
            if o['interface']==6:
                dongle=integer(o['dongleId'],0,65534);serial=integer(o['expectedDongleSerial'],0,0xffffffff)
                if len([d for d in self.discovery['dongles']if d['TMSiDongleID']==dongle and d['SerialNumber']==serial])!=1 or found[0]['SerialNumberDongle']!=serial:raise Failure('ownership')
                if found[0]['PairingStatus']!=1:raise Failure('unsupported')
            status=int(self.api.lib.TMSiOpenInterface(C.byref(self.handle),dongle,o['deviceId'],o['interface']))&0xffffffff
            if status:self.handle=C.c_void_p();raise Failure('device',status)
            if not self.handle.value:raise Failure('device')
            self.descriptor=self.describe()
            if o['operation']=='inspectDevice':self.result={'runtime':self.runtime(),'descriptor':self.descriptor};return
            if o['operation']=='manage':
                self.api.enable_controls()
                from apex_management import Management
                self.management=Management(self);self.result={'runtime':self.runtime(),'descriptor':self.descriptor};return
            if o['mode']not in ('signal','impedance'):raise Failure('input')
            source=o['source']
            if not isinstance(source,dict)or set(source)!={'targetUserId','connectionId','deviceId','transport'}or source['transport']!='native'or any(not isinstance(v,str)or not v.strip()or len(v)>256 for v in source.values()):raise Failure('input')
            if o['mode']=='signal'and any(type(o.get(k))is not bool for k in ('disableLiveImpedance','disableAverageReference')):raise Failure('input')
            self.width=len(self.descriptor['channels']if o['mode']=='signal'else self.descriptor['impedanceChannels'])
            if not self.width:raise Failure('unsupported')
            self.allocated_values=integer(o['batchSamples'],1,4096)*self.width
            if self.allocated_values>integer(o['maxValues'],1,1048576)or self.allocated_values*(8 if o['mode']=='signal'else 13)>integer(o['maxRetainedBytes'],1024,67108864):raise Failure('capacity')
            self.buffer=((C.c_float if o['mode']=='signal'else S['TMSiImpedanceSample'])*self.allocated_values)()
            self.api.checked('TMSiResetDeviceDataBuffer',self.handle);self.start_attempted=True;self.set_stream(True)
            deadline=time.monotonic()+integer(o['firstDataTimeoutMs'],1,120000)/1000;wait=.001
            while self.first is None:
                self.first=self.pull()
                if self.first is None:
                    if time.monotonic()>=deadline:raise Failure('deadline')
                    time.sleep(min(wait,max(0,deadline-time.monotonic())));wait=min(.05,wait*2)
            self.result={'runtime':self.runtime(),'descriptor':self.descriptor,'allocatedValues':self.allocated_values}
        except Exception as error:error.cleanup_report=self.close();raise
    def runtime(self):
        r=self.api.info();v=S['TMSiDeviceDriverVersionInfo']();self.api.checked('TMSiGetDeviceDriverVersionInfo',C.byref(v));r['libraryVersion']=snapshot(v,'TMSiDeviceDriverVersionInfo');return r
    def discover(self):
        maximum=integer(self.o['maxDevices'],1,64);devices=(S['TMSiDevList']*maximum)();dongles=(S['TMSiDongleList']*maximum)();n=C.c_uint32();k=C.c_uint32()
        self.api.checked('TMSiGetDeviceList',devices,maximum,self.o['interface'],C.byref(n))
        self.api.checked('TMSiGetDongleList',dongles,maximum,C.byref(k))
        if n.value>maximum or k.value>maximum:raise Failure('capacity')
        rows=[snapshot(d,'TMSiDevList')for d in devices[:n.value]];ports=[snapshot(d,'TMSiDongleList')for d in dongles[:k.value]]
        if len({d['TMSiDeviceID']for d in rows})!=len(rows)or any(d['TMSiDeviceID']==65535 for d in rows)or len({d['TMSiDongleID']for d in ports})!=len(ports):raise Failure('format')
        return {'devices':rows,'dongles':ports,'deviceTableAtCapacity':n.value==maximum,'dongleTableAtCapacity':k.value==maximum}
    def info(self):
        info=S['TMSiDevInfoReport']();self.api.checked('TMSiGetDeviceInfo',self.handle,C.byref(info))
        if info.SerialNumber!=self.o['expectedSerial']:raise Failure('ownership')
        if not 1<=info.NrOfChannels<=256 or info.NrOfImpChannels>256 or info.NrOfCyclingStates>256:raise Failure('capacity')
        return info
    def describe(self):
        info=self.info();cfg=S['TMSiDevSamplingCfg']();header=S['TMSiSampleMetadataHeader']()
        self.api.checked('TMSiGetDeviceSamplingConfig',self.handle,C.byref(cfg));self.api.checked('TMSiGetDeviceSampleMetadataHeader',self.handle,self.o['interface'],C.byref(header))
        channels=(S['TMSiChannelMetadata']*256)();cycling=(S['TMSiCyclingStateMetadata']*256)();references=(S['TMSiDevChanRef']*256)();impedance=(S['TMSiImpedanceMetadata']*256)();n=C.c_uint32();k=C.c_uint32();a=C.c_uint32();b=C.c_uint32()
        self.api.checked('TMSiGetDeviceSampleMetadata',self.handle,self.o['interface'],channels,256,C.byref(n),cycling,256,C.byref(k))
        self.api.checked('TMSiGetDeviceReferenceConfig',self.handle,references,256,C.byref(a));self.api.checked('TMSiGetDeviceImpedanceMetadata',self.handle,impedance,256,C.byref(b))
        if any(v>256 for v in (n.value,k.value,a.value,b.value)):raise Failure('capacity')
        if n.value!=header.NrOfChannels or n.value!=info.NrOfChannels or k.value!=header.NrOfCyclingStates or b.value!=info.NrOfImpChannels or not header.BaseFS:raise Failure('format')
        for items,field in [(channels[:n.value],'ChanIdx'),(cycling[:k.value],'CyclingIdx'),(impedance[:b.value],'ChanIdx'),(references[:a.value],'ChanIdx')]:
            if len({getattr(v,field)for v in items})!=len(items):raise Failure('format')
        for ch in channels[:n.value]:
            if not -1<=ch.ChanDivider<=31 or not -1<=ch.ImpDivider<=31:raise Failure('format')
        return {'info':snapshot(info,'TMSiDevInfoReport'),'configuration':snapshot(cfg,'TMSiDevSamplingCfg'),'header':snapshot(header,'TMSiSampleMetadataHeader'),
                'channels':[snapshot(v,'TMSiChannelMetadata')for v in channels[:n.value]],'cyclingStates':[snapshot(v,'TMSiCyclingStateMetadata')for v in cycling[:k.value]],'references':[snapshot(v,'TMSiDevChanRef')for v in references[:a.value]],'impedanceChannels':[snapshot(v,'TMSiImpedanceMetadata')for v in impedance[:b.value]]}
    def set_stream(self,start):
        if self.o['mode']=='signal':self.api.checked('TMSiSetDeviceSamplingRequest',self.handle,C.byref(S['TMSiDevSampleRequest'](int(start),int(self.o['disableLiveImpedance']),int(self.o['disableAverageReference']))))
        else:self.api.checked('TMSiSetDeviceImpedanceRequest',self.handle,C.byref(S['TMSiDevImpedanceRequest'](int(start))))
    def pull(self):
        count=C.c_uint32();kind=C.c_int32()
        if self.o['mode']=='signal':self.api.checked('TMSiGetDeviceData',self.handle,self.buffer,self.allocated_values,C.byref(count),C.byref(kind))
        else:self.api.checked('TMSiGetDeviceImpedanceData',self.handle,self.buffer,self.allocated_values,C.byref(count))
        self.native_reads+=1
        if count.value>self.o['batchSamples']or count.value*self.width>self.allocated_values:raise Failure('capacity')
        if count.value==0:self.empty_reads+=1;return None
        if self.o['mode']=='signal'and kind.value!=1:raise Failure('format')
        if self.sequence>=9007199254740991:raise Failure('capacity')
        out={'source':self.o['source'],'sequence':self.sequence,'receivedTimeNs':BigInt(time.monotonic_ns()),'sampleCount':int(count.value),'mode':self.o['mode']}
        if self.o['mode']=='signal':out.update(dataType=int(kind.value),samples=Typed('f32',C.string_at(self.buffer,count.value*self.width*4)))
        else:out.update(recordsPerSet=self.width,packedRecords=Typed('u8',C.string_at(self.buffer,count.value*self.width*6)))
        self.sequence+=1;return out
    def read(self):
        if self.closed or not self.handle.value:raise Failure('device')
        if self.first is not None:r,self.first=self.first,None
        else:r=self.pull()
        if r is not None:self.delivered+=1
        return r
    def command(self,method,args=None):
        if self.closed or not self.handle.value:raise Failure('device')
        if self.management is not None:
            if method not in ('getStatus','getPowerStatus','getInterfaceStatus','getClock','getCardStatus'):return self.management.command(method,{}if args is None else args)
            if method!='getInterfaceStatus'and args not in (None,{}):raise Failure('input')
        if method=='read':return self.read()
        if method=='getConfiguration':return self.descriptor
        if method=='getStatus':return {'info':snapshot(self.info(),'TMSiDevInfoReport'),'nativeReads':self.native_reads,'deliveredChunks':self.delivered,'emptyReads':self.empty_reads,'allocatedValues':self.allocated_values,'hostQueueChunks':int(self.first is not None),'receivedTimeNs':BigInt(time.monotonic_ns())}
        names={'getPowerStatus':('TMSiGetDevicePowerStatus','TMSiDevPowerStatus'),'getClock':('TMSiGetDeviceRTC','TMSiTime'),'getCardStatus':('TMSiGetDeviceCardStatus','TMSiDevCardStatus')}
        if method in names:
            function,kind=names[method];v=S[kind]();self.api.checked(function,self.handle,C.byref(v));return snapshot(v,kind)
        if method=='getInterfaceStatus':
            interface=self.o['interface']
            if args not in (None,{}):
                if self.management is None or type(args)is not dict or set(args)!={'interface'}or args['interface']not in (1,6):raise Failure('input')
                interface=args['interface']
            v=S['TMSiInterfaceStatus']();self.api.checked('TMSiGetDeviceInterfaceStatus',self.handle,interface,C.byref(v));return snapshot(v,'TMSiInterfaceStatus')
        raise Failure('unsupported')
    def close(self):
        if self.report is not None:return self.report
        stop=closed=None
        management_report=self.management.close()if self.management is not None else{}
        if self.handle.value:
            if self.start_attempted:
                try:self.set_stream(False);stop=0
                except Failure as e:stop=e.native_status
                except Exception:pass
            try:
                closed=int(self.api.lib.TMSiCloseInterface(self.handle))&0xffffffff
                if closed==0:self.handle=C.c_void_p()
            except Exception:pass
        self.first=None;self.buffer=None;self.closed=True
        self.report={**management_report,'forced':bool(self.handle.value)or(self.start_attempted and stop!=0)or management_report.get('forced',False),'samplingStopStatus':stop,'deviceCloseStatus':closed,'samplingStopAcknowledged':self.start_attempted and stop==0,'standaloneRecordingStopped':False,'handleClosed':not bool(self.handle.value)};return self.report
