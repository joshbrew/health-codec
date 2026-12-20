"""One SAGA handle and all C calls owned by the child main thread.
Demand reads use the SDK's own buffer;no competing poller,host queue or retries.
"""
import ctypes as C
from pathlib import Path
import sys,time
from saga_abi import ABI,Failure,STRUCTURES as S,integer,snapshot
sys.path.insert(0,str(Path(__file__).resolve().parents[3]/'transports'/'process'/'python'))
from health_wire import Typed,BigInt

class Session:
    def __init__(self,options,api=None):
        self.o=options;self.api=api or ABI(options['libraryPath'],options['librarySha256']);self.handle=C.c_void_p()
        self.closed=False;self.report=None;self.start_attempted=False;self.sequence=0;self.first=None;self.management=None
        self.allocated_values=0;self.native_reads=0;self.delivered=0;self.empty_reads=0
        try:
            operation=options['operation']
            if operation=='inspect':self.result=self.api.info();return
            if options['dockInterface']not in (1,2)or options['recorderInterface']not in (3,4,5):raise Failure('input')
            if operation in ('init','inspectDevice','manage'):
                integer(options['deviceId'],0,65534);integer(options['expectedSerial'],0,0xffffffff);integer(options['expectedDockSerial'],0,0xffffffff)
            if operation=='init':
                if options['mode']not in ('signal','impedance'):raise Failure('input')
                source=options['source']
                if not isinstance(source,dict)or set(source)!={'targetUserId','connectionId','deviceId','transport'}or source['transport']!='native'or any(not isinstance(v,str)or not v or len(v)>256 for v in source.values()):raise Failure('input')
                if options['mode']=='signal'and any(type(options.get(k))is not bool for k in ('disableAutoswitch','disableRepairLogging','disableAverageReference')):raise Failure('input')
            self.devices=self.discover()
            if operation=='discover':self.result={'runtime':self.api.info(),'devices':self.devices};return
            selected=[d for d in self.devices if d['TMSiDeviceID']==options['deviceId']and d['DRSerialNr']==options['expectedSerial']and d['DSSerialNr']==options['expectedDockSerial']]
            if len(selected)!=1:raise Failure('ownership')
            # Busy/already-open is never recovered by closing/reopening someone else's handle.
            status=int(self.api.lib.TMSiOpenDevice(C.byref(self.handle),options['deviceId'],options['recorderInterface']))&0xffffffff
            if status:
                self.handle=C.c_void_p();raise Failure('device',status)
            if not self.handle.value:raise Failure('device')
            self.descriptor=self.describe()
            if operation=='inspectDevice':self.result={'runtime':self.api.info(),'descriptor':self.descriptor};return
            if operation=='manage':
                self.api.enable_controls()
                from management import Management
                self.management=Management(self);self.result={'runtime':self.api.info(),'descriptor':self.descriptor};return
            self.active=[i for i,ch in enumerate(self.descriptor['channels'])if ch['ChanDivider'if options['mode']=='signal'else'ImpDivider']>=0]
            if not self.active:raise Failure('unsupported')
            self.width=len(self.active)
            self.allocated_values=integer(options['batchSamples'],1,4096)*self.width
            if self.allocated_values>integer(options['maxValues'],1,1048576):raise Failure('capacity')
            if self.allocated_values*8>integer(options['maxRetainedBytes'],1024,67108864):raise Failure('capacity')
            self.buffer=(C.c_float*self.allocated_values)()
            self.api.checked('TMSiResetDeviceDataBuffer',self.handle)
            self.start_attempted=True;self.set_stream(True)
            # Readiness includes actual data with matching native data-type tag.
            deadline=time.monotonic()+integer(options['firstDataTimeoutMs'],1,120000)/1000
            wait=.001
            while self.first is None:
                self.first=self.pull_native()
                if self.first is None:
                    if time.monotonic()>=deadline:raise Failure('deadline')
                    time.sleep(min(wait,max(0,deadline-time.monotonic())));wait=min(.05,wait*2)
            self.result={'runtime':self.api.info(),'descriptor':self.descriptor,'activeChannelIndices':self.active,'allocatedValues':self.allocated_values}
        except Exception as error:
            error.cleanup_report=self.close();raise

    def discover(self):
        # Fixed SDK table entries use0xffff as unused sentinel;no implicit retries.
        maximum=integer(self.o['maxDevices'],1,64);rows=(S['TMSiDevList']*maximum)()
        for row in rows:row.TMSiDeviceID=65535
        self.api.checked('TMSiGetDeviceList',rows,maximum,integer(self.o['dockInterface'],1,2),integer(self.o['recorderInterface'],3,5))
        result=[snapshot(row,'TMSiDevList')for row in rows if row.TMSiDeviceID!=65535]
        ids=[r['TMSiDeviceID']for r in result]
        if len(set(ids))!=len(ids):raise Failure('format')
        return result

    def status(self):
        value=S['TMSiDevStatReport']();self.api.checked('TMSiGetDeviceStatus',self.handle,C.byref(value))
        result=snapshot(value,'TMSiDevStatReport')
        if result['DRSerialNr']!=self.o['expectedSerial']or result['DSSerialNr']!=self.o['expectedDockSerial']:raise Failure('ownership')
        if not 1<=result['NrOfChannels']<=256 or result['NrOfBatteries']>16:raise Failure('capacity')
        return result

    def describe(self):
        status=self.status();cfg=S['TMSiDevGetConfig']();channels=(S['TMSiDevChDesc']*256)()
        self.api.checked('TMSiGetDeviceConfig',self.handle,C.byref(cfg),channels,256)
        if cfg.DRSerialNumber!=self.o['expectedSerial']:raise Failure('ownership')
        if cfg.NrOfChannels!=status['NrOfChannels']or not 1<=cfg.BaseSampleRateHz<=65535:raise Failure('format')
        if cfg.NrOfSensors>256:raise Failure('capacity')
        for row in channels[:cfg.NrOfChannels]:
            if not -1<=row.ChanDivider<=31 or not -1<=row.ImpDivider<=31:raise Failure('format')
        return {'status':status,'configuration':snapshot(cfg,'TMSiDevGetConfig'),'channels':[snapshot(ch,'TMSiDevChDesc')for ch in channels[:cfg.NrOfChannels]]}

    def verify(self):
        # The handle is exclusively process-owned and identity was checked before
        # start. Do not send slow configuration/control queries for every chunk;
        # some driver states reject them during sampling. Native errors and data
        # tags remain authoritative;external configuration changes are not inferred.
        if self.closed or not self.handle.value:raise Failure('device')

    def set_stream(self,start):
        if self.o['mode']=='impedance':
            request=S['TMSiDevImpReq'](int(start));self.api.checked('TMSiSetDeviceImpedance',self.handle,C.byref(request))
        else:
            # Explicit sampling behavior is pinned by the host;no settings/RTC/SD writes.
            request=S['TMSiDevSampleReq'](int(start),int(self.o['disableAutoswitch']),int(self.o['disableRepairLogging']),int(self.o['disableAverageReference']))
            self.api.checked('TMSiSetDeviceSampling',self.handle,C.byref(request))

    def pull_native(self):
        count,kind=C.c_uint32(),C.c_int32()
        self.api.checked('TMSiGetDeviceData',self.handle,self.buffer,self.allocated_values,C.byref(count),C.byref(kind));self.native_reads+=1
        if count.value>self.o['batchSamples']or count.value*self.width>self.allocated_values:raise Failure('capacity')
        if count.value==0:self.empty_reads+=1;return None
        if kind.value!=(1 if self.o['mode']=='signal'else 2):raise Failure('format')
        if self.sequence>=9007199254740991:raise Failure('capacity')
        raw=C.string_at(self.buffer,count.value*self.width*4)
        result={'source':self.o['source'],'sequence':self.sequence,'receivedTimeNs':BigInt(time.monotonic_ns()),'sampleCount':int(count.value),'dataType':int(kind.value),'samples':Typed('f32',raw)}
        self.sequence+=1;return result

    def read(self):
        self.verify()
        if self.first is not None:result,self.first=self.first,None
        else:result=self.pull_native()
        if result is not None:self.delivered+=1
        return result

    def full_status(self):
        status=self.status();full=S['TMSiDevFullStatReport']();batteries=(S['TMSiDevBatReport']*max(1,status['NrOfBatteries']))();clock=S['TMSiTime']();storage=S['TMSiDevStorageReport']()
        self.api.checked('TMSiGetFullDeviceStatus',self.handle,C.byref(full),batteries,status['NrOfBatteries'],C.byref(clock),C.byref(storage))
        if full.DRSerialNr!=self.o['expectedSerial']or full.DSSerialNr!=self.o['expectedDockSerial']:raise Failure('ownership')
        return {'status':snapshot(full,'TMSiDevFullStatReport'),'batteries':[snapshot(b,'TMSiDevBatReport')for b in batteries[:status['NrOfBatteries']]],'clock':snapshot(clock,'TMSiTime'),'storage':snapshot(storage,'TMSiDevStorageReport'),'receivedTimeNs':BigInt(time.monotonic_ns())}

    def sensors(self):
        rows=(S['TMSiDevGetSens']*256)();count=C.c_uint32()
        self.api.checked('TMSiGetDeviceSensor',self.handle,rows,256,C.byref(count))
        if count.value>256:raise Failure('capacity')
        return [snapshot(row,'TMSiDevGetSens')for row in rows[:count.value]]

    def command(self,method,args=None):
        if self.management is not None:
            self.verify()
            if method in ('getStatus','getFullStatus','getSensors'):
                if args not in (None,{}):raise Failure('input')
            else:return self.management.command(method,{}if args is None else args)
        if method=='read':return self.read()
        self.verify()
        if method=='getStatus':return {'status':self.status(),'receivedTimeNs':BigInt(time.monotonic_ns()),'nativeReads':self.native_reads,'deliveredChunks':self.delivered,'emptyReads':self.empty_reads,'allocatedValues':self.allocated_values,'hostQueueChunks':int(self.first is not None)}
        if method=='getConfiguration':return self.descriptor
        if method=='getFullStatus':return self.full_status()
        if method=='getSensors':return self.sensors()
        raise Failure('unsupported')

    def close(self):
        if self.report is not None:return self.report
        stop_status=close_status=None;had_stream=self.start_attempted
        management_report=self.management.close()if self.management is not None else{}
        if self.handle.value:
            if had_stream:
                try:self.set_stream(False);stop_status=0
                except Failure as error:stop_status=error.native_status
                except Exception:pass
            try:
                close_status=int(self.api.lib.TMSiCloseDevice(self.handle))&0xffffffff
                if close_status==0:self.handle=C.c_void_p()
            except Exception:pass
        self.first=None;self.buffer=None;self.closed=True
        self.report={'forced':bool(self.handle.value)or(had_stream and stop_status!=0),'samplingStopStatus':stop_status,'deviceCloseStatus':close_status,
                     'samplingStopAcknowledged':had_stream and stop_status==0,'standaloneRecordingStopped':False,'handleClosed':not bool(self.handle.value)}
        self.report.update({k:v for k,v in management_report.items()if k!='forced'});self.report['forced']=self.report['forced']or management_report.get('forced',False)
        return self.report
