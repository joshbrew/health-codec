"""Synthetic pointer/packed-C-structure harness;not a device/driver simulator."""
import ctypes as C,struct
from saga_abi import STRUCTURES as S,SCHEMA,ctype
class FakeLibrary:
    def __init__(self,scenario='normal'):
        self.scenario=scenario;self.calls=[];self.streaming=False;self.mode=1;self.reads=0;self.opened=False;self.statuses=0;self.writes=[];self.rate=4000
    def __getattr__(self,name):
        if name.startswith('TMSi'):
            if self.scenario=='missing-symbol'and name=='TMSiGetDeviceSensor':raise AttributeError(name)
            if self.scenario=='control-missing'and name=='TMSiSetDeviceRTC':raise AttributeError(name)
            spec={**SCHEMA['functions'],**SCHEMA['controlFunctions']}[name]
            # Actual ctypes foreign-call trampoline:argument widths/pointer types
            # and returned uint32 statuses are exercised,not inert Python attrs.
            prototype=C.CFUNCTYPE(ctype(spec['returns']),*[ctype(t)for t in spec['arguments']])
            fn=prototype(lambda *a:self.invoke(name,*a));setattr(self,name,fn);return fn
        raise AttributeError(name)
    def status(self):return S['TMSiDevStatReport'](9,8 if self.scenario=='identity-drift'and self.statuses>1 else 7,1,4,0x200,1,2,5)
    def channel(self,i):
        c=S['TMSiDevChDesc']();c.ChannelType=[1,2,5,6,3][i];c.ChannelFormat=32 if i in (2,3)else 0x0110;c.ChanDivider=[0,1,0,0,-1][i];c.ImpDivider=[0,-1,0,0,-1][i];c.Exp=-6 if i<2 else 0;c.UnitName=b'V'if i<2 else b'-';c.DefChanName=('CH'+str(i)).encode();c.AltChanName=('label'+str(i)).encode();return c
    def invoke(self,name,*a):
        self.calls.append(name)
        if name=='TMSiGetDeviceList':
            a[0][0]=S['TMSiDevList'](17,9,1,7)
            if self.scenario=='duplicate':a[0][1]=S['TMSiDevList'](17,9,1,7)
            return 0
        if name=='TMSiOpenDevice':
            C.cast(a[0],C.POINTER(C.c_void_p))[0]=1234
            if self.scenario=='busy':return 0x0201000d
            self.opened=True;return 0
        if name=='TMSiCloseDevice':
            if self.scenario=='close-error':return 0x03002001
            self.opened=False;return 0
        if name=='TMSiGetDeviceStatus':
            self.statuses+=1;C.cast(a[1],C.POINTER(S['TMSiDevStatReport']))[0]=self.status();return 0
        if name=='TMSiGetDeviceConfig':
            cfg=S['TMSiDevGetConfig']();cfg.DRSerialNumber=7;cfg.NrOfChannels=300 if self.scenario=='channels-overflow'else 5;cfg.NrOfHWChannels=3;cfg.NrOfSensors=1;cfg.BaseSampleRateHz=self.rate;cfg.DeviceName=b'SAGA native';cfg.RefMethod=1;cfg.AutoRefMethod=0;cfg.RepairLogging=1
            C.cast(a[1],C.POINTER(S['TMSiDevGetConfig']))[0]=cfg
            for i in range(5):a[2][i]=self.channel(i)
            return 0
        if name=='TMSiResetDeviceDataBuffer':return 0
        if name in ('TMSiSetDeviceSampling','TMSiSetDeviceImpedance'):
            kind='TMSiDevSampleReq'if name.endswith('Sampling')else'TMSiDevImpReq';r=C.cast(a[1],C.POINTER(S[kind])).contents
            start=bool(r.SetSamplingMode if kind=='TMSiDevSampleReq'else r.SetImpedanceMode)
            if not start and self.scenario=='stop-error':return 0x03001005
            self.streaming=start;self.mode=1 if kind=='TMSiDevSampleReq'else 2;return 0
        if name=='TMSiGetDeviceData':
            self.reads+=1
            if self.scenario=='read-error'and self.reads>1:return 0x03001005
            count=0 if self.scenario=='no-data'or self.reads>2 else 2
            if self.scenario=='count-overflow':count=100000
            C.cast(a[3],C.POINTER(C.c_uint32))[0]=count;C.cast(a[4],C.POINTER(C.c_int32))[0]=1 if self.scenario=='stored-wrong-kind'else 3 if self.scenario=='wrong-kind'else self.mode
            if count and count<100:
                words=[0x80000000,0x7fc12345,0x800000ff,0xffffffff,0x3fa00000,1,0,0x01000001]if self.mode in (1,3)else[0x3f800000,0x40000000,0x40400000,0x40800000,0x40a00000,0x40c00000]
                C.memmove(a[1],struct.pack('<'+str(len(words))+'I',*words),min(len(words),a[2])*4)
            return 0
        if name=='TMSiGetFullDeviceStatus':
            full=S['TMSiDevFullStatReport'](9,7,0,30,1,-1,123);C.cast(a[1],C.POINTER(type(full)))[0]=full
            for i in range(a[3]):a[2][i]=S['TMSiDevBatReport'](i,-10,3700,100,200,-30,-1,70,99,5)
            clock=S['TMSiTime'](59,58,23,31,0,126,6,30);C.cast(a[4],C.POINTER(type(clock)))[0]=clock
            storage=S['TMSiDevStorageReport'](4000,2000);C.cast(a[5],C.POINTER(type(storage)))[0]=storage;return 0
        if name=='TMSiGetDeviceSensor':
            C.cast(a[3],C.POINTER(C.c_uint32))[0]=300 if self.scenario=='sensor-overflow'else 1
            r=S['TMSiDevGetSens']();r.ChanNr=4;r.IOMode=20;r.SensorID=-1
            for i in range(128):r.SensorMetaData[i]=(i+128)%256-128
            a[1][0]=r;return 0
        if name in ('TMSiSetDeviceConfig','TMSiSetDeviceRTC','TMSiSetDeviceAmbConfig'):
            if self.scenario=='write-error':return 0x03001005
            kind={'TMSiSetDeviceConfig':'TMSiDevSetConfig','TMSiSetDeviceRTC':'TMSiTime','TMSiSetDeviceAmbConfig':'TMSiDevRecCfg'}[name]
            self.writes.append((name,C.string_at(a[1],C.sizeof(S[kind]))))
            if name=='TMSiSetDeviceConfig':self.rate=a[1].contents.SetBaseSampleRateHz
            return 0
        if name=='TMSiGetDeviceAmbConfig':
            cfg=S['TMSiDevRecCfg']();cfg.ProtoVer=1;cfg.StartTime=S['TMSiTime'](1,2,3,4,0,126,1,2);cfg.IntervalDays=-1;cfg.PatientID[0]=-1;a[1][0]=cfg;return 0
        if name=='TMSiGetDeviceStorageList':
            if self.scenario=='large-directory':
                for i in range(a[2]):
                    row=S['TMSiDevRecList']();row.RecFileID=i;row.RecFileName=('record'+str(i)).encode();row.StartTime=S['TMSiTime'](1,2,3,4,0,126,1,2);row.StopTime=S['TMSiTime'](0,0,0,0,-1,-32768,0,0);a[1][i]=row
                a[3][0]=a[2];return 0

            row=S['TMSiDevRecList']();row.RecFileID=65535;row.RecFileName=b'card-record';row.StartTime=S['TMSiTime'](1,2,3,4,0,126,1,2);a[1][0]=row;a[3][0]=a[2]+1 if self.scenario=='storage-overflow'else 1;return 0
        if name=='TMSiGetRecordingFile':
            if not a[2]and self.scenario=='transfer-stop-error':return 0x03001005
            self.mode=3 if a[2]else 1;self.reads=0
            details=S['TMSiDevRecDetails']();details.RecFileID=a[1]if a[1]<32768 else a[1]-65536;details.NoOfSamples=4;details.PatientID=b'original-patient';details.ImpAvailable=1;a[3][0]=details
            for i in range(a[5]):a[4][i]=S['TMSiDevImpReport'](i,1.25+i)
            return 0
        raise AssertionError(name)
