"""Original ctypes trampolines; no vendor DLL or copied SDK implementation."""
import ctypes as C,time

class FakeLibrary:
    def __init__(self,scenario='normal'):
        self.scenario=scenario;self.calls=[];self.buffers=[];self.callbacks={}
        version=b'1.13.1'if scenario!='wrong-version'else b'9.0'
        if scenario=='long-version':version=b'a'*257
        if scenario=='nonascii-version':version=b'\xff'
        self.version=C.create_string_buffer(version);self.buffers.append(self.version)
        self.error=C.create_string_buffer(b'native failure');self.buffers.append(self.error)
        def get_version():
            self.calls.append('DSI_GetAPIVersion')
            if scenario=='stall':time.sleep(60)
            return None if scenario=='null-version'else C.addressof(self.version)
        def get_error():
            self.calls.append('DSI_Error')
            return C.addressof(self.error)if scenario=='native-error'else None
        for name,fn in [('DSI_GetAPIVersion',get_version),('DSI_Error',get_error)]:
            if scenario=='missing-version'and name=='DSI_GetAPIVersion':continue
            self.callbacks[name]=C.CFUNCTYPE(C.c_void_p)(fn)
        self.callbacks['DSI_Headset_GetSerialNumber']=C.CFUNCTYPE(C.c_uint32,C.c_void_p)(lambda h:0xffffffff)
    def __getattr__(self,name):
        if name not in self.callbacks:raise AttributeError(name)
        return self.callbacks[name]
