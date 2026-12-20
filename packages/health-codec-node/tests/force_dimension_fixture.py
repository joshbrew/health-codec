"""Original synthetic ABI shim;real packaged ctypes Session and canonical IPC.
Not a Force Dimension SDK,simulator,driver or physical device.
"""
import ctypes as C
import importlib.util
import os
from pathlib import Path
import sys
import threading
import time

root=Path(__file__).resolve().parent
bridge_path=root/'node_modules/health-codec-node/src/integrations/force-dimension/bridge.py'
if not bridge_path.is_file(): bridge_path=root.parent/'src/integrations/force-dimension/bridge.py'
spec=importlib.util.spec_from_file_location('fd_bridge',bridge_path)
bridge=importlib.util.module_from_spec(spec);spec.loader.exec_module(bridge)

class Function:
    def __init__(self,lib,name): self.lib,self.name=lib,name
    def __call__(self,*args):
        assert len(args)==len(self.argtypes),self.name
        return self.lib.invoke(self.name,args)

class Library:
    def __init__(self,mode): self.mode=mode;self.calls=[];self.threads=set();self.open=False;self.reads=0;self.stop_count=0
    def __getattr__(self,name):
        if not name.startswith('dhd'): raise AttributeError(name)
        if self.mode=='missing-symbol' and name=='dhdClose': raise AttributeError(name)
        fn=Function(self,name);setattr(self,name,fn);return fn
    def invoke(self,name,args):
        self.calls.append(name);self.threads.add(threading.get_ident())
        # Validate critical ABI widths and explicit IDs independently of Session.
        fn=getattr(self,name)
        if name=='dhdGetSerialNumber': assert fn.argtypes==[C.POINTER(C.c_ushort),C.c_byte]
        if name in bridge.SCALARS: assert fn.argtypes==[C.POINTER(C.c_double)]*len(bridge.SCALARS[name].split())+[C.c_byte]
        if name in bridge.MATRICES: assert fn.argtypes==[C.POINTER(C.c_double)]*len(bridge.MATRICES[name])+[C.POINTER(C.c_double*3),C.c_byte]
        if name=='dhdGetSDKVersion': assert fn.restype is None and fn.argtypes==[C.POINTER(C.c_int)]*4
        if name in ('dhdOpenID','dhdStop','dhdClose'): assert fn.argtypes==[C.c_byte]
        if name not in ('dhdOpenID','dhdGetSDKVersion','dhdGetSDKVersionStr','dhdGetDeviceCount','dhdGetAvailableCount','dhdGetDeviceID','dhdErrorGetLast','dhdErrorGetStr'): assert args[-1]==7, (name,args)
        if name=='dhdGetSDKVersion':
            for p,v in zip(args,[3,17,6 if self.mode=='wrong-version' else 7,12]): C.cast(p,C.POINTER(C.c_int))[0]=v
            return None
        if name=='dhdGetSDKVersionStr': return b'3.17.7-fixture'
        if name=='dhdGetDeviceCount': return 2
        if name=='dhdGetAvailableCount': return 0 if self.mode=='unavailable' else 2
        if name=='dhdGetDeviceID': return 7 if self.mode=='borrowed' else -1
        if name=='dhdOpenID':
            if self.mode=='init-hang': time.sleep(5)
            if self.mode=='open-error': return -1
            if self.mode=='bad-id': return 200
            assert args[0]==1
            self.open=True;return 7
        if name=='dhdErrorGetLast': return 7
        if name=='dhdErrorGetStr': return b'fixture timeout\xff'
        if name=='dhdGetSystemType': return 104
        if name=='dhdGetSystemName': return b'sigma.7 fixture\xff'
        if name=='dhdGetSerialNumber': C.cast(args[0],C.POINTER(C.c_ushort))[0]=65535 if self.mode!='wrong-serial' else 123;return 0
        if name in bridge.CAPS.values(): return name!='dhdIsLeftHanded'
        if name=='dhdStop':
            self.stop_count+=1
            if self.mode=='stop-error' or (self.mode=='close-stop-error' and self.stop_count>1): return -1
            if self.mode=='close-hang' and self.stop_count>1: time.sleep(5)
            return 0
        if name=='dhdClose': self.open=False;return -1 if self.mode=='close-error' else 0
        if name=='dhdGetStatus':
            for i in range(17): args[0][i]=6 if i==14 else (1 if i in (0,1,2,6) else 0)
            if self.mode=='force-enabled': args[0][5]=1
            return 0
        if name in bridge.READS:
            self.reads+=1
            if self.mode=='native-crash': os._exit(9)
            if self.mode=='read-hang': time.sleep(5)
            if self.mode=='read-slow': time.sleep(0.15)
            if self.mode=='printf': print('SDK diagnostic output',flush=True)
            if name in bridge.MATRICES:
                for i,p in enumerate(args[:len(bridge.MATRICES[name])]): C.cast(p,C.POINTER(C.c_double))[0]=-0.0 if i==0 else float(i)
                m=args[-2]
                for i in range(3):
                    for j in range(3): m[i][j]=-0.0 if (i,j)==(0,1) else float(i==j)
            else:
                for i,p in enumerate(args[:-1]): C.cast(p,C.POINTER(C.c_double))[0]=-0.0 if i==0 else (float('nan') if self.mode=='nan' else float(i))
            return -1 if self.mode=='read-error' else (2 if self.mode=='unexpected-return' else 1 if self.mode=='cached' else 0)
        raise AssertionError(name)

class Session(bridge.Session):
    def __init__(self,options):
        self.fixture=Library(Path(options['libraryPath']).stem)
        super().__init__(options,self.fixture)
        if self.fixture.mode=='bad-metadata': self.meta['serialNumber']=4
    def read(self,operations):
        value=super().read(operations)
        for r in value: r['fixture']={'calls':self.fixture.calls[:],'nativeThreadCount':len(self.fixture.threads),'nativeReads':self.fixture.reads}
        if self.fixture.mode=='bad-device': value[0]['deviceId']=8
        if self.fixture.mode=='wrong-size': value.append(value[0])
        return value
    def close(self):
        r=super().close()
        # No transport-native structures are added here. Close still exercises
        # production acknowledgement and actual child exit accounting.
        return r

if __name__=='__main__': bridge.main(Session)
