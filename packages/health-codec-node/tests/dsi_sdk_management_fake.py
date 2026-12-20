import ctypes as C,threading
from dsi_sdk_acquisition_fake import FakeLibrary as AcquisitionLibrary
from acquisition import AcquisitionDeclarations,SCHEMA
class FakeLibrary(AcquisitionLibrary):
    def __init__(self,scenario='normal'):
        super().__init__(scenario);self.message_callback=None;self.impedance=False;self.reset=False;self.channel_count=3
        self.channel_names={101:b'C3',102:b'EMG',103:b'TRG'};self.source_names={201:b'raw-source',202:b'\xffsource'};self.montage=b'C3-A2,EMG,TRG';self.reference=b'A2';self.alarms=[-2147483648,0,17];self.history={101:[-0.0,float('nan'),16777217.0]}
        decl=AcquisitionDeclarations(SCHEMA)
        for name,spec in SCHEMA['managementFunctions'].items():
            if scenario=='missing-management'and name=='DSI_Headset_StartImpedanceDriver':continue
            def make(name):return lambda *a:self.invoke(name,a)
            self.callbacks[name]=C.CFUNCTYPE(decl.ctype(spec['returns']),*[decl.ctype(k)for k in spec['arguments']])(make(name))
    def emit(self,raw=b'original\xfflog',level=-7):
        if self.message_callback:self.message_callback(self.string(raw),level)
    def invoke(self,n,a):
        h=a[0]if a else None
        if n=='DSI_Headset_SetMessageCallback':
            self.calls.append(n);self.arguments.append((n,a));self.message_callback=a[1]if bool(a[1])else None
            if self.message_callback:self.emit(b'subscribed')
            elif self.scenario=='failed-message-detach':self.error_raw=b'detach failed'
            return
        if n=='DSI_Headset_Connect':
            value=super().invoke(n,a);self.emit()
            if self.scenario=='log-flood':
                for _ in range(300):self.emit(b'whole record')
            if self.scenario=='log-oversize':self.emit(b'x'*4097)
            if self.scenario=='log-thread':
                t=threading.Thread(target=self.emit);t.start();t.join()
            return value
        if n=='DSI_Headset_GetNumberOfChannels':self.calls.append(n);return self.channel_count
        if n=='DSI_Channel_GetName':self.calls.append(n);return self.string(self.channel_names.get(h,b'added'))
        if n=='DSI_Source_GetName':self.calls.append(n);return self.string(self.source_names[h])
        if n=='DSI_Headset_GetMontageString':return self.string(self.montage)
        if n=='DSI_Headset_GetReferenceString':return self.string(self.reference)
        if n=='DSI_Headset_GetImpedanceDriverMode':return int(self.impedance)
        if n=='DSI_Headset_GetAnalogResetMode':return int(self.reset)
        if n=='DSI_Channel_GetNumberOfBufferedSamples':return len(self.history.get(h,[]))
        if n not in SCHEMA['managementFunctions']and n!='DSI_Headset_ChooseChannels':return super().invoke(n,a)
        self.calls.append(n);self.arguments.append((n,a))
        if n=='DSI_Headset_StartImpedanceDriver':self.impedance=True;return
        if n=='DSI_Headset_StopImpedanceDriver':
            if self.scenario=='failed-impedance-stop':self.error_raw=b'impedance stop rejected'
            else:self.impedance=False
            return
        if n=='DSI_Source_GetImpedanceEEG':return -1.0 if h==202 else 1000001.25
        if n=='DSI_Headset_GetImpedanceCMF':return -2.5
        if n=='DSI_Headset_GetBatteryLevel':return -1.0 if a[1]<0 else 50.25+a[1]
        if n=='DSI_Headset_GetBatteryLevelString':return self.string(b'battery\xff')
        if n=='DSI_Headset_IsBlueToothInitialized':return 1
        if n=='DSI_Headset_GetNumberOfAlarms':return len(self.alarms)
        if n=='DSI_Headset_GetAlarm':return self.alarms.pop(0)if a[1]else self.alarms[0]
        if n=='DSI_Headset_ClearAlarms':self.alarms=[];return
        if n=='DSI_Headset_GetSourceNames':return self.string(b'native names')
        if n=='DSI_Headset_ChooseChannels':self.channel_count=3;self.montage=a[1];self.reference=a[2];return
        if n=='DSI_Headset_ForgetMontage':self.channel_count=0;return
        if n.startswith('DSI_Headset_AddChannelToMontage'):self.channel_count+=1;return
        if n=='DSI_Headset_SetDefaultReference':self.reference=a[1];return
        if n=='DSI_Headset_SetTraditionalReference':self.reference=b'A1/2+A2/2';return self.string(self.reference)
        if n=='DSI_Channel_SetName':self.channel_names[h]=a[1];return
        if n=='DSI_Source_SetName':self.source_names[h]=a[1];return
        if n=='DSI_Headset_RenameSource':return 0
        if n=='DSI_Headset_AddSourceAliases':return 1
        if n in ('DSI_Headset_StartAnalogReset','DSI_Headset_LockAnalogReset'):self.reset=True;return
        if n=='DSI_Headset_ReleaseAnalogReset':
            if self.scenario=='failed-reset-release':self.error_raw=b'release rejected'
            else:self.reset=False
            return
        if n=='DSI_Channel_ReadBuffered':return self.history[h].pop(0)
        if n=='DSI_Channel_FlushOutputBuffer':self.history[h]=[];return
        if n=='DSI_Channel_CalculateRawSignal':return -120.25
        if n=='DSI_Headset_GetNumberOfProcessingStages':return 1
        if n=='DSI_Headset_GetProcessingStageByIndex':return 501
        if n=='DSI_ProcessingStage_GetNumberOfChannels':return 1
        if n=='DSI_ProcessingStage_GetName':return self.string(b'filter-stage')
        if n=='DSI_ProcessingStage_GetChannelByIndex':return 101
        return None
