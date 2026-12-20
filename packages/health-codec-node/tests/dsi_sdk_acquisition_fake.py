import ctypes as C,math,threading,time
from dsi_sdk_fake import FakeLibrary as ProbeLibrary
from acquisition import AcquisitionDeclarations,SCHEMA
class FakeLibrary(ProbeLibrary):
    def __init__(self,scenario='normal',capacity=16):
        super().__init__();self.scenario=scenario;self.capacity=capacity;self.started=False;self.callback=None;self.tick=0;self.error_raw=None;self.port=b'COM_TEST';self.arguments=[]
        decl=AcquisitionDeclarations(SCHEMA)
        self.callbacks['DSI_Error']=C.CFUNCTYPE(C.c_void_p)(lambda:self.string(self.error_raw)if self.error_raw else None)
        def clear():
            p=self.string(self.error_raw)if self.error_raw else None;self.error_raw=None;return p
        self.callbacks['DSI_ClearError']=C.CFUNCTYPE(C.c_void_p)(clear)
        for name,spec in SCHEMA['acquisitionFunctions'].items():
            if name=='DSI_ClearError':continue
            if scenario=='missing-acquisition'and name=='DSI_Headset_StartDataAcquisition':continue
            def make(name):return lambda *args:self.invoke(name,args)
            self.callbacks[name]=C.CFUNCTYPE(decl.ctype(spec['returns']),*[decl.ctype(k)for k in spec['arguments']])(make(name))
    def string(self,value):
        if value is None:return None
        b=C.create_string_buffer(value);self.buffers.append(b);return C.addressof(b)
    def invoke(self,n,a):
        self.calls.append(n);self.arguments.append((n,a))
        h=a[0]if a else None
        if n=='DSI_Headset_New':return 17
        if n=='DSI_Headset_Connect':self.port=a[1];return
        if n=='DSI_Headset_IsConnected':return 1
        if n=='DSI_Headset_GetSerialNumber':return 8 if  self.scenario=='wrong-serial'else 7
        if n=='DSI_Headset_GetSamplingRate':return 1000000.0 if self.scenario=='high-rate' else 300.0
        if n=='DSI_Headset_GetFilterMode':return 2
        if n=='DSI_Headset_GetDataAcquisitionMode':return int(self.started)
        if n in ['DSI_Headset_GetImpedanceDriverMode','DSI_Headset_GetAnalogResetMode']:return -1
        if n=='DSI_Headset_GetNumberOfChannels':return 3
        if n=='DSI_Headset_GetNumberOfSources':return 2
        if n=='DSI_Headset_GetSensorCount':return 2
        if n=='DSI_Headset_GetChannelByIndex':return 101+a[1]
        if n=='DSI_Headset_GetSourceByIndex':return 201 if self.scenario=='repeated-source-handle' else 201+a[1]
        if n=='DSI_Headset_SetSampleCallback':self.callback=a[1]if bool(a[1])else None;return
        if n=='DSI_Headset_StartDataAcquisition':self.started=True;return
        if n=='DSI_Headset_StopDataAcquisition':
            self.started=False
            if self.scenario=='failed-stop':self.error_raw=b'stop rejected'
            return
        if n=='DSI_Headset_Idle':
            if self.scenario=='stall':time.sleep(60)
            if self.started and self.callback and self.scenario!='empty':
                burst=self.capacity+1 if  self.scenario=='overflow'else 3
                def emit():
                    for _ in range(burst):
                        self.tick+=1;self.callback(18 if  self.scenario=='wrong-callback-handle'else 17,3.0-self.tick/1000,None)
                if self.scenario=='foreign-thread':
                    t=threading.Thread(target=emit);t.start();t.join()
                else:emit()
            return
        if n=='DSI_Channel_GetSignal':
            if self.scenario=='callback-error':self.error_raw=b'getter failed'
            return (-0.0 if  self.tick==1 else float('nan')if self.tick==2 else float('inf'))if h==101 else 16777217.0+self.tick if h==102 else 255.0
        if n=='DSI_Source_GetSignal':return -300.5 if h==201 else 4294967295.0
        if n=='DSI_Source_GetGain':return float('inf')if h==202 else 2.0
        if n=='DSI_Source_GetDCOffset':return -0.0
        if n=='DSI_Channel_IsTrigger':return int(h==103)
        if n=='DSI_Channel_IsReferentialEEG':return int(h==101)
        if n.startswith('DSI_Source_Is'):return int(n.endswith('IsSensor')or n.endswith('IsReferentialEEG')and h==201)
        if n=='DSI_Headset_SecondsSinceConnection':return -1.0
        if n in ['DSI_Headset_GetNumberOfBufferedSamples','DSI_Channel_GetNumberOfBufferedSamples']:return 0
        if n in ['DSI_Headset_GetNumberOfOverflowedSamples','DSI_Channel_GetNumberOfOverflowedSamples']:return (1<<54)+3
        if n=='DSI_Channel_GetBufferCapacity':return 100
        values={'DSI_Headset_GetPort':self.port,'DSI_Headset_GetFirmwareRevision':b'FW1','DSI_Headset_GetInfoString':b'original\ninfo','DSI_Headset_GetMontageString':b'C3-A2,EMG,TRG','DSI_Headset_GetReferenceString':b'A2','DSI_Headset_GetFactoryReferenceString':b'A1-A2',
        'DSI_Channel_GetName':{101:b'C3',102:b'EMG',103:b'TRG'}.get(h),'DSI_Channel_GetString':{101:b'C3-A2',102:b'BIP1-BIP2',103:b'TRG'}.get(h),'DSI_Source_GetName':b'raw-source'if h==201 else b'\xffsource'}
        if n in values:return self.string(values[n])
        return None
