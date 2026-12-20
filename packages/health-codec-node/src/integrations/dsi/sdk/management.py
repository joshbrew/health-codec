"""Explicit idle C controls and bounded original per-headset SDK messages."""
import ctypes as C
import collections,threading,time
from declaration_abi import Failure,integer
from health_wire import BigInt,Typed
from probe import cbytes
MESSAGE_CALLBACK=C.CFUNCTYPE(C.c_int,C.c_void_p,C.c_int)
NULL_MESSAGE_CALLBACK=MESSAGE_CALLBACK()
METHODS=['getConfiguration','getImpedance','startImpedance','stopImpedance','pump','getBattery','queryBattery','getAlarms','readAlarm','clearAlarms','getSourceNames','setMontage','addMontageSource','addMontageExpression','setDefaultReference','setTraditionalReference','forgetMontage','useNamingScheme','renameSource','addSourceAliases','setChannelName','setSourceName','setVerbosity','setBufferDurations','flushBuffers','configureBatch','configureBufferingController','startAnalogReset','lockAnalogReset','releaseAnalogReset','shutdown','getSignals','readBufferedChannel','flushChannelBuffer','getProcessingStages','readMessages']

def fields(value,keys):
    if type(value)is not dict or set(value)!=set(keys):raise Failure('input')
    return value
def text_value(raw):
    try:utf8=raw.decode('utf-8')if raw is not None else None
    except UnicodeDecodeError:utf8=None
    return {'bytes':raw,'utf8':utf8}

class Management:
    def __init__(self,owner,o):
        self.owner=owner;self.capacity=integer(o['maxLogRecords'],1,256);self.max_bytes=integer(o['maxLogBytes'],4096,1048576)
        self.messages=collections.deque();self.message_bytes=0;self.lock=threading.Lock();self.observed=0;self.dropped=0;self.oversized=0;self.copy_errors=0
        self.attached=False;self.callback=MESSAGE_CALLBACK(self.message);self.impedance_attempted=False;self.impedance_stop_attempted=False;self.impedance_stopped=True
        self.reset_owned=False;self.reset_release_attempted=False;self.reset_released=True
    def call(self,*args):return self.owner.call(*args)
    def attach(self):
        self.attached=True
        self.call('DSI_Headset_SetMessageCallback',self.owner.handle,self.callback)
    def message(self,pointer,level):
        if self.owner.closed:return 1
        # No SDK function is called here. Logging may originate on an SDK
        # thread;the bounded byte copy/queue has a separate short lock.
        try:
            with self.lock:
                if len(self.messages)>=self.capacity:self.observed+=1;self.dropped+=1;return 1
            raw=cbytes(pointer,4096)
            with self.lock:
                if self.owner.closed:return 1
                self.observed+=1
                if len(self.messages)>=self.capacity or self.message_bytes+len(raw or b'')>self.max_bytes:self.dropped+=1;return 1
                self.messages.append({'sequence':BigInt(self.observed),'receivedTimeNs':BigInt(time.monotonic_ns()),'level':level,'message':text_value(raw)})
                self.message_bytes+=len(raw or b'')
        except Exception as error:
            with self.lock:
                self.observed+=1;self.dropped+=1
                if isinstance(error,Failure)and error.code=='capacity':self.oversized+=1
                else:self.copy_errors+=1
        return 1
    def logs(self,maximum):
        integer(maximum,1,256)
        with self.lock:
            records=[self.messages.popleft()for _ in range(min(maximum,len(self.messages)))]
            self.message_bytes-=sum(len(r['message']['bytes']or b'')for r in records)
            return {'source':self.owner.source,'records':records,'bufferedRecords':len(self.messages),'bufferedBytes':self.message_bytes,'capacityRecords':self.capacity,'capacityBytes':self.max_bytes,'observedMessages':BigInt(self.observed),'droppedMessages':BigInt(self.dropped),'oversizedMessages':BigInt(self.oversized),'copyErrors':BigInt(self.copy_errors)}
    def receipt(self,requested,native=None,refresh=False):
        return {'nativeReturned':True,'requested':requested,'nativeResult':native,**({'observed':self.owner.refresh()}if refresh else{})}
    def index(self,value,kind):
        values=self.owner.channels if kind=='channel'else self.owner.sources
        return values[integer(value,0,len(values)-1)]
    def command(self,name,a):
        from acquisition import ascii_text,number
        o=self.owner;h=o.handle
        if name=='getConfiguration':fields(a,[]);return o.refresh()
        if name=='readMessages':fields(a,['maxRecords']);return self.logs(a['maxRecords'])
        if name=='pump':
            fields(a,['seconds']);number(a['seconds'],0,5);self.call('DSI_Headset_Idle',h,a['seconds']);return self.receipt(a)
        if name=='getImpedance':
            fields(a,['sourceIndices']);ids=a['sourceIndices']
            if ids is None:ids=[s['sourceIndex']for s in o.metadata['sources']if s['isReferentialEeg']!=0]
            if type(ids)is not list or len(ids)>256 or len(set(ids))!=len(ids):raise Failure('input')
            rows=[{'sourceIndex':i,'source':o.metadata['sources'][integer(i,0,len(o.sources)-1)],'value':self.call('DSI_Source_GetImpedanceEEG',self.index(i,'source')),'unit':'device-native'}for i in ids]
            return {'source':o.source,'driverMode':self.call('DSI_Headset_GetImpedanceDriverMode',h),'sources':rows,'commonModeFault':{'value':self.call('DSI_Headset_GetImpedanceCMF',h),'unit':'device-native'}}
        if name=='startImpedance':
            fields(a,[])
            if self.impedance_attempted and not self.impedance_stopped:raise Failure('busy')
            self.impedance_attempted=True;self.impedance_stop_attempted=False;self.impedance_stopped=False
            self.call('DSI_Headset_StartImpedanceDriver',h);return self.receipt({})
        if name=='stopImpedance':
            fields(a,[])
            owned=self.impedance_attempted and not self.impedance_stopped
            self.impedance_stop_attempted=True;self.impedance_stopped=False
            self.call('DSI_Headset_StopImpedanceDriver',h);self.impedance_stopped=True
            return {'nativeReturned':True,'wasOwned':owned}
        if name=='queryBattery':fields(a,[]);self.call('DSI_Headset_SendBatteryQuery',h);return self.receipt({})
        if name=='getBattery':
            fields(a,['batteryIndices']);ids=a['batteryIndices']
            if type(ids)is not list or len(ids)>16 or len(set(ids))!=len(ids):raise Failure('input')
            return {'levels':[{'batteryIndex':integer(i,-2147483648,2147483647),'value':self.call('DSI_Headset_GetBatteryLevel',h,i),'unit':'device-native'}for i in ids],'text':o.text('DSI_Headset_GetBatteryLevelString',h,budget=False),'bluetoothInitialized':self.call('DSI_Headset_IsBlueToothInitialized',h)}
        if name=='getAlarms':fields(a,[]);return {'count':BigInt(self.call('DSI_Headset_GetNumberOfAlarms',h))}
        if name=='readAlarm':
            fields(a,['remove'])
            if type(a['remove'])is not bool:raise Failure('input')
            before=BigInt(self.call('DSI_Headset_GetNumberOfAlarms',h))
            return {'countBefore':before,'value':None if before==0 else self.call('DSI_Headset_GetAlarm',h,int(a['remove'])),'removedRequested':a['remove'],'countAfter':BigInt(self.call('DSI_Headset_GetNumberOfAlarms',h))}
        if name=='getSourceNames':
            fields(a,['selection']);mask=integer(a['selection'],0,65535)
            return text_value(cbytes(self.call('DSI_Headset_GetSourceNames',h,mask),16384))
        if name=='setMontage':
            fields(a,['montage','reference','autoswap'])
            if type(a['autoswap'])is not bool:raise Failure('input')
            self.call('DSI_Headset_ChooseChannels',h,ascii_text(a['montage']),ascii_text(a['reference'],True),int(a['autoswap']));return self.receipt(a,refresh=True)
        if name=='addMontageSource':fields(a,['sourceIndex']);self.call('DSI_Headset_AddChannelToMontage_FromSource',h,self.index(a['sourceIndex'],'source'));return self.receipt(a,refresh=True)
        if name in ('addMontageExpression','setDefaultReference','setTraditionalReference'):
            fields(a,['autoswap']if name=='setTraditionalReference'else['expression','autoswap'])
            if type(a['autoswap'])is not bool:raise Failure('input')
            fn={'addMontageExpression':'DSI_Headset_AddChannelToMontage_FromString','setDefaultReference':'DSI_Headset_SetDefaultReference','setTraditionalReference':'DSI_Headset_SetTraditionalReference'}[name]
            args=[h]+([]if name=='setTraditionalReference'else[ascii_text(a['expression'],name=='setDefaultReference')])+[int(a['autoswap'])]
            result=self.call(fn,*args)
            if name=='setTraditionalReference':result=text_value(cbytes(result,1024))
            return self.receipt(a,result,True)
        if name in ('useNamingScheme','addSourceAliases'):
            key='scheme'if name=='useNamingScheme'else'aliases';fields(a,[key]);fn='DSI_Headset_UseNamingScheme'if name=='useNamingScheme'else'DSI_Headset_AddSourceAliases'
            return self.receipt(a,self.call(fn,h,ascii_text(a[key])),True)
        if name=='renameSource':fields(a,['from','to']);return self.receipt(a,self.call('DSI_Headset_RenameSource',h,ascii_text(a['from']),ascii_text(a['to'])),True)
        if name in ('setChannelName','setSourceName'):
            channel=name=='setChannelName';key='channelIndex'if channel else'sourceIndex';fields(a,[key,'name'])
            self.call('DSI_Channel_SetName'if channel else'DSI_Source_SetName',self.index(a[key],'channel'if channel else'source'),ascii_text(a['name'],True));return self.receipt(a,refresh=True)
        if name=='setVerbosity':fields(a,['level']);self.call('DSI_Headset_SetVerbosity',h,integer(a['level'],-2147483648,2147483647));return self.receipt(a)
        if name=='setBufferDurations':
            fields(a,['signalSeconds','impedanceSeconds']);number(a['signalSeconds'],0.001,60);number(a['impedanceSeconds'],0.001,60)
            import math
            rate=number(o.metadata['sampleRateHz'],0.000001,1000000)
            if (math.ceil(rate*a['signalSeconds'])+math.ceil(rate*a['impedanceSeconds']))*(len(o.channels)+len(o.sources))>1048576:raise Failure('capacity')
            self.call('DSI_Headset_ReallocateBuffers',h,a['signalSeconds'],a['impedanceSeconds']);return self.receipt(a)
        if name=='configureBatch':
            fields(a,['sampleCount','targetDelaySeconds']);integer(a['sampleCount'],1,4096);number(a['targetDelaySeconds'],0,5);self.call('DSI_Headset_ConfigureBatch',h,a['sampleCount'],a['targetDelaySeconds']);return self.receipt(a)
        if name=='configureBufferingController':
            fields(a,['secondsBetweenUpdates','smoothing','P','I','D']);number(a['secondsBetweenUpdates'],0.001,60)
            for k in ['smoothing','P','I','D']:number(a[k],-1000000,1000000)
            self.call('DSI_Headset_ConfigureBufferingController',h,*[a[k]for k in ['secondsBetweenUpdates','smoothing','P','I','D']]);return self.receipt(a)
        if name in ('startAnalogReset','lockAnalogReset','releaseAnalogReset'):
            fields(a,[])
            if name!='releaseAnalogReset':self.reset_owned=True;self.reset_release_attempted=False;self.reset_released=False
            else:self.reset_release_attempted=True;self.reset_released=False
            self.call({'startAnalogReset':'DSI_Headset_StartAnalogReset','lockAnalogReset':'DSI_Headset_LockAnalogReset','releaseAnalogReset':'DSI_Headset_ReleaseAnalogReset'}[name],h)
            if name=='releaseAnalogReset':self.reset_released=True
            return self.receipt({})
        if name in ('forgetMontage','flushBuffers','clearAlarms','shutdown'):
            fields(a,[]);self.call({'forgetMontage':'DSI_Headset_ForgetMontage','flushBuffers':'DSI_Headset_FlushBuffers','clearAlarms':'DSI_Headset_ClearAlarms','shutdown':'DSI_Headset_Shutdown'}[name],h)
            return self.receipt({},refresh=name=='forgetMontage')
        if name=='getSignals':
            fields(a,[])
            return {'source':o.source,'channels':[{'channelIndex':i,'value':self.call('DSI_Channel_GetSignal',c),'calculatedRawValue':self.call('DSI_Channel_CalculateRawSignal',c)}for i,c in enumerate(o.channels)],'sources':[{'sourceIndex':i,'value':self.call('DSI_Source_GetSignal',s)}for i,s in enumerate(o.sources)],'unit':'device-native'}
        if name in ('readBufferedChannel','flushChannelBuffer'):
            fields(a,['channelIndex','maxSamples']if name=='readBufferedChannel'else['channelIndex']);c=self.index(a['channelIndex'],'channel')
            if name=='flushChannelBuffer':self.call('DSI_Channel_FlushOutputBuffer',c);return self.receipt(a)
            maximum=integer(a['maxSamples'],1,4096);before=self.call('DSI_Channel_GetNumberOfBufferedSamples',c);n=min(maximum,before)
            out=(C.c_double*n)(*[self.call('DSI_Channel_ReadBuffered',c)for _ in range(n)])
            return {'channelIndex':a['channelIndex'],'samples':Typed('f64',C.string_at(out,C.sizeof(out))),'countBefore':BigInt(before),'countAfter':BigInt(self.call('DSI_Channel_GetNumberOfBufferedSamples',c)),'capacity':BigInt(self.call('DSI_Channel_GetBufferCapacity',c)),'overflowed':BigInt(self.call('DSI_Channel_GetNumberOfOverflowedSamples',c)),'unit':'device-native','clock':None}
        if name=='getProcessingStages':
            fields(a,[]);n=integer(self.call('DSI_Headset_GetNumberOfProcessingStages',h),0,64);stages=[];total=0;o.text_bytes=0
            for i in range(n):
                p=self.call('DSI_Headset_GetProcessingStageByIndex',h,i)
                if not p:raise Failure('metadata')
                count=integer(self.call('DSI_ProcessingStage_GetNumberOfChannels',p),0,256);total+=count
                if total>256:raise Failure('capacity')
                channels=[]
                for j in range(count):
                    c=self.call('DSI_ProcessingStage_GetChannelByIndex',p,j)
                    if not c:raise Failure('metadata')
                    channels.append({'channelIndex':j,'name':o.text('DSI_Channel_GetName',c),'expression':o.text('DSI_Channel_GetString',c)})
                stages.append({'stageIndex':i,'name':o.text('DSI_ProcessingStage_GetName',p),'channels':channels})
            return {'stages':stages}
        raise Failure('input')
    def close(self):
        o=self.owner;report={'messageCallbackDetached':not self.attached,'impedanceStopAttempted':self.impedance_stop_attempted,'impedanceStopAcknowledged':self.impedance_stopped,'analogResetReleaseAttempted':self.reset_release_attempted,'analogResetReleased':self.reset_released}
        def attempt(key,name):
            try:self.call(name,o.handle);report[key]=True
            except Exception:report[key]=False
        if o.handle:
            if self.attached:
                try:self.call('DSI_Headset_SetMessageCallback',o.handle,NULL_MESSAGE_CALLBACK);report['messageCallbackDetached']=True
                except Exception:report['messageCallbackDetached']=False
            if self.impedance_attempted and not self.impedance_stopped:
                report['impedanceStopAttempted']=True
                if not self.impedance_stop_attempted:attempt('impedanceStopAcknowledged','DSI_Headset_StopImpedanceDriver')
            if self.reset_owned and not self.reset_released:
                report['analogResetReleaseAttempted']=True
                if not self.reset_release_attempted:attempt('analogResetReleased','DSI_Headset_ReleaseAnalogReset')
        report['messages']=self.logs(256);return report
