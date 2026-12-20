"""Synthetic ctypes-pointer/callback harness;not a vendor SDK or BLE simulator."""
import ctypes as C
from pathlib import Path
import threading
from abi import Version,DeviceInfo,Battery,ChargingSettings,BleDevice,Annotation,CoreConfig


class Function:
    def __init__(self,fn):self.fn=fn
    def __call__(self,*args):return self.fn(*args)


class FakeLibrary:
    def __init__(self,scenario='normal',directory=None):
        self.scenario,self.directory=scenario,Path(directory or'.').resolve()
        self.connected=self.streaming=False
        self.calls=[];self.timers=[];self.enabled={};self.rate=6
        self.gains={};self.bias=None;self.impedance=0;self.annotation_writes=[];self.cleared=False
        self.charging=ChargingSettings(False,200)
        self.cfg=CoreConfig();self.cfg.log_buffer_size=42;self.cfg.chunk_size=25;self.cfg.log_level=2;self.cfg.enable_logs=True;self.cfg.append_logs=True
        self.cfg.log_path=str(self.directory/'fixture.log').encode('utf-8')
        self.chunk_callback=self.battery_callback=self.disconnect_callback=None
        self.version=Version(3,6,0 if scenario=='version'else 1)
        self.info=DeviceInfo(2,Version(3,0,0),Version(1,2,3),8 if scenario=='serial'else 7,4)
        self.ids=[0,1,2,1025,2049,2497,2498,2499,2561,2562,2563,2625,65535]
        self.typecodes=[2,0,3,1,1,3,0,0,0,0,0,1,3]
        self.kinds=(C.c_uint8*len(self.typecodes))(*self.typecodes)
        self.anno_bytes=[C.create_string_buffer(b'native-note'),C.create_string_buffer(b'\xff')]
        self.annos=(Annotation*2)(Annotation(2**64-1,C.addressof(self.anno_bytes[0])),Annotation(7,C.addressof(self.anno_bytes[1])))
        self.strings=[C.create_string_buffer(b'BA TEST 007'),C.create_string_buffer(b'00:11:22:33:44:55'),C.create_string_buffer(b'\xff')]
        self.devices=(BleDevice*2)(BleDevice(C.addressof(self.strings[0]),C.addressof(self.strings[1])),BleDevice(C.addressof(self.strings[2]),C.addressof(self.strings[1])))
        self.battery=Battery(72,True,False)
        self.emissions=0

    def __getattr__(self,name):
        if name.startswith('ba_'):
            fn=Function(lambda *args:self.invoke(name[3:],*args));setattr(self,name,fn);return fn
        raise AttributeError(name)

    def after(self,fn):
        timer=threading.Timer(.04,fn);timer.daemon=True;self.timers.append(timer);timer.start()

    def invoke(self,name,*a):
        self.calls.append(name)
        if name=='core_get_version':return C.pointer(self.version)
        if name=='core_init':return 5 if self.scenario=='init-error'else 0
        if name=='core_close':return 8 if self.scenario=='close-error'else 0
        if name=='core_get_config':
            C.cast(a[0],C.POINTER(CoreConfig))[0]=self.cfg;return 0
        if name=='core_set_config':
            if self.scenario=='config-error':return 4
            if self.scenario!='config-drift':self.cfg=CoreConfig.from_buffer_copy(C.string_at(a[0],C.sizeof(CoreConfig)))
            return 0
        if name=='core_scan':
            C.cast(a[0],C.POINTER(C.POINTER(BleDevice)))[0]=C.cast(self.devices,C.POINTER(BleDevice))
            C.cast(a[1],C.POINTER(C.c_size_t))[0]=500 if self.scenario=='scan-overflow'else 2;return 0
        if name=='eeg_manager_new':return 1234
        if name=='eeg_manager_free':return None
        if name=='eeg_manager_connect':
            if self.scenario=='connect-status':return 2
            if self.scenario=='connect-timeout':return 0
            def complete():self.connected=True;a[2](True,a[3])
            self.after(complete)if self.scenario=='delayed'else complete();return 0
        if name=='eeg_manager_disconnect':self.connected=False;self.streaming=False;return None
        if name=='eeg_manager_is_connected':return self.connected
        if name=='eeg_manager_is_streaming':return self.streaming
        if name=='eeg_manager_load_config':a[1](a[2]);return 0
        if name=='eeg_manager_set_channel_enabled':self.enabled[a[1]]=a[2];return None
        if name=='eeg_manager_set_channel_gain':self.gains[a[1]]=a[2];return None
        if name=='eeg_manager_set_channel_bias':assert len(a)==2;self.bias=a[1];return None
        if name=='eeg_manager_set_impedance_mode':self.impedance=a[1];return None
        if name=='eeg_manager_set_data_stream_rate':self.rate=a[1];return 0
        if name=='eeg_manager_get_device_info':return C.pointer(self.info)
        if name=='eeg_manager_get_sample_frequency':return 250 if self.scenario=='rate-hz'else self.rate
        if name=='eeg_manager_get_channel_index':
            return self.ids.index(a[1])if a[1]in self.ids else 2**64-1
        if name=='eeg_manager_get_stream_channel_data_types':
            if self.scenario=='bad-type':self.kinds[0]=5
            C.cast(a[1],C.POINTER(C.POINTER(C.c_uint8)))[0]=C.cast(self.kinds,C.POINTER(C.c_uint8))
            C.cast(a[2],C.POINTER(C.c_size_t))[0]=len(self.typecodes);return None
        if name=='eeg_manager_set_callback_chunk':self.chunk_callback=a[1];return None
        if name=='eeg_manager_set_callback_battery':self.battery_callback=a[1];return None
        if name=='eeg_manager_set_callback_disconnect':self.disconnect_callback=a[1];return None
        if name=='eeg_manager_start_stream':
            self.streaming=True
            def complete():
                a[1](a[2])
                if self.scenario=='resume-drift'and self.emissions:self.kinds[1]=1
                if self.scenario!='no-data':self.emit()
            self.after(complete)if self.scenario=='delayed'else complete();return 0
        if name=='eeg_manager_stop_stream':
            if self.scenario=='stop-timeout':return 0
            self.streaming=False;a[1](a[2]);return 0
        if name=='eeg_manager_get_charging_settings':return self.charging
        if name=='eeg_manager_set_charging_settings':
            if self.scenario=='charging-reject':return False
            if self.scenario!='charging-drift':self.charging=ChargingSettings(a[1].enabled,a[1].sleep_timeout)
            return True
        if name=='eeg_manager_annotate':
            if self.scenario=='annotate-error':return 3
            self.annotation_writes.append(a[1]);return 0
        if name=='eeg_manager_clear_annotations':self.cleared=True;return None
        if name=='eeg_manager_get_battery_info':
            if self.battery_callback and self.scenario!='battery-unreported':self.battery_callback(C.pointer(self.battery),None)
            return self.battery
        if name=='eeg_manager_get_annotations':
            if self.scenario=='overflow':
                for _ in range(5):self.emit()
            if self.scenario=='disconnect'and self.disconnect_callback:self.connected=False;self.disconnect_callback(None)
            C.cast(a[1],C.POINTER(C.POINTER(Annotation)))[0]=C.cast(self.annos,C.POINTER(Annotation))
            C.cast(a[2],C.POINTER(C.c_size_t))[0]=5000 if self.scenario=='annotations-overflow'else(0 if self.cleared else 2);return None
        if name=='core_device_features_get':return 5678
        if name=='core_device_features_has_accel'or name=='core_device_features_has_gyro':return True
        if name=='core_device_features_is_bipolar':return False
        if name=='core_device_features_electrode_count':return 2
        raise AssertionError(name)

    def emit(self):
        if not self.chunk_callback:return
        arrays=[]
        for i,k in enumerate(self.typecodes):
            if k==2:row=(C.c_size_t*4)(2**64-1,0,0,2)
            elif k==1:row=(C.c_uint8*4)(0,1,255 if self.ids[i]==2049 else 0,1)
            elif k==0:row=(C.c_float*4)(-0.0,float('nan'),float('inf'),1.25)
            else:row=(C.c_double*4)(-0.0,float('nan'),float('inf'),5e-324)
            arrays.append(row)
        pointers=(C.c_void_p*len(arrays))(*(C.addressof(r)for r in arrays))
        if self.scenario=='null-row':pointers[1]=None
        self.chunk_callback(pointers,4,None);self.emissions+=1
        # Native storage is overwritten immediately after callback return.
        for row in arrays:
            for i in range(4):row[i]=9
