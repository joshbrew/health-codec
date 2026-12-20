"""Synthetic APEX foreign-call trampoline with real packed pointers,not a driver."""
import ctypes as C,struct
from apex_abi import SCHEMA,ctype,STRUCTURES as S
class FakeLibrary:
    def __init__(self,scenario='normal'):self.scenario=scenario;self.calls=[];self.mode='signal';self.reads=0;self.opened=False;self.gets=0;self.writes=[];self.events=0;self.rate=1000
    def __getattr__(self,name):
        functions={**SCHEMA['functions'],**SCHEMA.get('controlFunctions',{})}
        if name in functions:
            if self.scenario=='missing-symbol'and name=='TMSiGetDeviceImpedanceData':raise AttributeError(name)
            if self.scenario=='control-missing'and name=='TMSiSetDeviceRTC':raise AttributeError(name)
            spec=functions[name];fn=C.CFUNCTYPE(ctype(spec['returns']),*[ctype(t)for t in spec['arguments']])(lambda *args:self.invoke(name,*args));setattr(self,name,fn);return fn
        raise AttributeError(name)
    def invoke(self,name,*a):
        self.calls.append(name)
        if name=='TMSiGetDeviceDriverVersionInfo':
            v=S['TMSiDeviceDriverVersionInfo']();v.DllVersion=0x200;v.DllVersionString=b'2.0-test';v.LibUsbVersion=0x100;a[0][0]=v;return 0
        if name=='TMSiGetDeviceList':
            a[0][0]=S['TMSiDevList'](17,7,2 if self.scenario=='unpaired'else 1,9);a[3][0]=1000 if self.scenario=='count-overflow'else 1;return 0
        if name=='TMSiGetDongleList':a[0][0]=S['TMSiDongleList'](19,9);a[2][0]=1;return 0
        if name=='TMSiOpenInterface':
            a[0][0]=1234
            if self.scenario=='busy':return 0x01010004
            self.opened=True;return 0
        if name=='TMSiCloseInterface':
            if self.scenario=='close-error':return 0x0300100c
            self.opened=False;return 0
        if name=='TMSiGetDeviceInfo':
            self.gets+=1;v=S['TMSiDevInfoReport']();v.SerialNumber=8 if self.scenario=='identity-drift'and self.gets>1 else 7;v.DevID=123;v.APIVersion=0x200;v.NrOfChannels=4;v.NrOfHWChannels=2;v.NrOfImpChannels=2;v.NrOfCyclingStates=1;v.DeviceName=b'APEX test';a[1][0]=v;return 0
        if name=='TMSiGetDeviceSamplingConfig':a[1][0]=S['TMSiDevSamplingCfg'](self.rate,-1,1);return 0
        if name=='TMSiGetDeviceSampleMetadataHeader':a[2][0]=S['TMSiSampleMetadataHeader'](self.rate,4,1,a[1]);return 0
        if name=='TMSiGetDeviceSampleMetadata':
            for i,idx in enumerate([8,3,12,15]):
                v=S['TMSiChannelMetadata']();v.ChanIdx=idx;v.ChannelType=[1,2,5,6][i];v.ChannelFormat=32 if i>1 else 0x110;v.ChanDivider=-1 if i==1 else 0;v.ImpDivider=0;v.Unitconva=1.25;v.Unitconvb=-0.0;v.Exp=-6;v.UnitName=b'V';v.AltChanName=('ch'+str(idx)).encode();a[2][i]=v
            a[4][0]=300 if self.scenario=='metadata-overflow'else 4
            cycling=S['TMSiCyclingStateMetadata']();cycling.CyclingIdx=5;cycling.ST1Unitconva=1.5;cycling.ST2Unitconvb=-2.5;a[5][0]=cycling;a[7][0]=1;return 0
        if name=='TMSiGetDeviceReferenceConfig':a[1][0]=S['TMSiDevChanRef'](8,1);a[1][1]=S['TMSiDevChanRef'](3,-1);a[3][0]=2;return 0
        if name=='TMSiGetDeviceImpedanceMetadata':
            for i,idx in enumerate([8,3]):
                v=S['TMSiImpedanceMetadata']();v.ChanIdx=idx;v.ChanName=('ch'+str(idx)).encode();v.ImpedanceReUnit=b'kOhm';v.ImpedanceImUnit=b'native-im';a[1][i]=v
            a[3][0]=2;return 0
        if name=='TMSiResetDeviceDataBuffer':return 0
        if name in ('TMSiSetDeviceSamplingRequest','TMSiSetDeviceImpedanceRequest'):
            start=a[1].contents.StartStop
            if start==0 and self.scenario=='stop-error':return 0x03001009
            self.mode='signal'if name=='TMSiSetDeviceSamplingRequest'else'impedance';return 0
        if name in ('TMSiGetDeviceData','TMSiGetDeviceImpedanceData'):
            self.reads+=1
            if self.scenario=='read-error'and self.reads>1:return 0x03001009
            count=0 if self.scenario=='no-data'or self.reads>2 else 2;a[3][0]=count
            if self.mode=='stored'and self.scenario=='stored-count-overflow':count=100000;a[3][0]=count
            if name=='TMSiGetDeviceData':
                a[4][0]=1 if self.mode=='stored'and self.scenario=='stored-wrong-kind'else 3 if self.mode=='stored'or self.scenario=='wrong-kind'else 1
                raw=struct.pack('<6I',0x80000000,0xffffffff,0x1000001,0x7fc12345,0,1)if self.mode=='stored'else struct.pack('<8I',0x80000000,0x7fc12345,0xffffffff,0xffffffff,0x3fa00000,1,0,0x1000001)
            else:raw=struct.pack('<HhhHhhHhhHhh',3,-32768,32767,8,-2,3,65535,7,-9,3,1,-1)
            if count and count<100:C.memmove(a[1],raw,min(len(raw),a[2]*(4 if name=='TMSiGetDeviceData'else 6)))
            return 0
        if name=='TMSiGetDevicePowerStatus':a[1][0]=S['TMSiDevPowerStatus'](-10,3700,100,200,-30,-1,70,99,5,-1,1);return 0
        if name=='TMSiGetDeviceRTC':a[1][0]=S['TMSiTime'](59,58,23,31,0,126,6,30);return 0
        if name=='TMSiGetDeviceInterfaceStatus':a[2][0]=S['TMSiInterfaceStatus'](-1,1);return 0
        if name=='TMSiGetDeviceCardStatus':a[1][0]=S['TMSiDevCardStatus'](3,4000000,2000000);return 0
        if name=='TMSiPairDevice':self.writes.append((name,*a));return 0x03001004 if self.scenario=='pair-error'else 0
        if name in ('TMSiSetDeviceSamplingConfig','TMSiSetDeviceChannelConfig','TMSiSetDeviceReferenceConfig','TMSiSetDeviceRTC','TMSiSetDeviceCardRecordingConfig'):
            if self.scenario=='write-error':return 0x03001005
            kinds={'TMSiSetDeviceSamplingConfig':'TMSiDevSamplingCfg','TMSiSetDeviceChannelConfig':'TMSiDevAltChName','TMSiSetDeviceReferenceConfig':'TMSiDevChanRef','TMSiSetDeviceRTC':'TMSiTime','TMSiSetDeviceCardRecordingConfig':'TMSiDevCardRecCfg'};kind=kinds[name];n=a[2]if name in ('TMSiSetDeviceChannelConfig','TMSiSetDeviceReferenceConfig')else 1
            self.writes.append((name,C.string_at(a[1],C.sizeof(S[kind])*n)))
            if name=='TMSiSetDeviceSamplingConfig':self.rate=a[1].contents.BaseSampleRate
            return 0
        if name=='TMSiSetDeviceInterfaceConfig':self.writes.append((name,*a[1:]));return 0
        if name in ('TMSiResetDeviceCard','TMSiSetDeviceFactoryDefaults','TMSiResetEventBuffer'):
            self.writes.append((name,));self.events=1;return 0
        if name=='TMSiGetDeviceCardRecordingConfig':
            cfg=S['TMSiDevCardRecCfg']();cfg.ProtoVer=1;cfg.StartTime=S['TMSiTime'](1,2,3,4,0,126,1,2);cfg.UserString1=b'original-notes';a[1][0]=cfg;return 0
        if name=='TMSiGetDeviceChannelConfig':
            for i,idx in enumerate([8,3,12,15]):a[1][i]=S['TMSiDevChName'](idx,('fixed'+str(idx)).encode());a[2][i]=S['TMSiDevAltChName'](idx,('label'+str(idx)).encode())
            a[4][0]=300 if self.scenario=='names-overflow'else 4;return 0
        if name=='TMSiGetDeviceCardFileList':
            if self.scenario=='large-directory':
                for i in range(a[2]):
                    row=S['TMSiDevCardFileInfo']();row.RecFileID=i;row.RecFileName=('record'+str(i)).encode();row.StartTime=S['TMSiTime'](1,2,3,4,0,126,1,2);row.StopTime=S['TMSiTime'](0,0,0,0,-1,-32768,0,0);a[1][i]=row
                a[3][0]=a[2];return 0

            row=S['TMSiDevCardFileInfo']();row.RecFileID=65535;row.RecFileName=b'APEX-record';row.StartTime=S['TMSiTime'](1,2,3,4,0,126,1,2);a[1][0]=row;a[3][0]=a[2]+1 if self.scenario=='storage-overflow'else 1;return 0
        if name=='TMSiGetDeviceCardFileMetadataHeader':a[2][0]=S['TMSiFileMetadataHeader'](1024,300 if self.scenario=='file-header-overflow'else 3,1,2,6);return 0
        if name=='TMSiGetDeviceCardFileMetadata':
            details=S['TMSiDevCardFileDetails']();details.RecFileID=0 if self.scenario=='file-wrong-id'else a[1];details.NumberOfSamples=0xffffffff;details.RecFileName=b'original-file';details.StartTime=S['TMSiTime'](1,2,3,4,0,126,1,2);details.ImpAvailable=1;details.UserString1=b'original-annotation';a[2][0]=details
            for i,idx in enumerate([51,52,99]):
                row=S['TMSiChannelMetadata']();row.ChanIdx=idx;row.ChannelType=[1,5,6][i];row.ChanDivider=-1 if i==0 else 0;row.Unitconva=2.0;row.Unitconvb=-0.0;row.UnitName=b'original';row.AltChanName=('file'+str(idx)).encode();a[3][i]=row
            a[5][0]=300 if self.scenario=='file-metadata-overflow'else 2 if self.scenario=='file-header-mismatch'else 3
            cycle=S['TMSiCyclingStateMetadata']();cycle.CyclingIdx=77;cycle.ST1Unitconva=1.25;a[6][0]=cycle;a[8][0]=1
            a[9][0]=S['TMSiDevImpReportMetadata'](2,b'ohm',b'nF')
            a[10][0]=S['TMSiDevImpReport'](52,b'file52',-32768,32767);a[10][1]=S['TMSiDevImpReport'](65535,b'unknown',-2,3);a[12][0]=2;return 0
        if name=='TMSiSetDeviceCardFileRequest':
            request=a[1].contents;self.writes.append((name,C.string_at(a[1],C.sizeof(type(request)))))
            if not request.StartStop and self.scenario=='transfer-stop-error':return 0x03001005
            self.mode='stored'if request.StartStop else'signal';self.reads=0;return 0
        if name=='TMSiGetEventBuffered':a[0][0]=max(0,1-self.events);return 0
        if name=='TMSiGetEvent':
            if self.scenario=='event-buffer-code':return 0x03001009
            if self.events:return 0x03001012
            self.events+=1;a[0][0]=S['TMSiEvent'](0,1,99,77);return 0
        raise AssertionError(name)
