"""Selected libusb1.0 owner. Independent ABI;no libnifalcon/vendor code.
Only this process main thread touches native resources. No detach/reset/flash.
"""
import ctypes as C
import os
import sys
import time
from runtime import Failure,integer,ZERO,valid

P=C.c_void_p
I=C.c_int
U8=C.c_uint8
U16=C.c_uint16
class Descriptor(C.Structure):
    _pack_=1
    _fields_=[('length',U8),('kind',U8),('usb',U16),('deviceClass',U8),('subclass',U8),('protocol',U8),('packet0',U8),('vendor',U16),('product',U16),('device',U16),('manufacturer',U8),('productIndex',U8),('serialIndex',U8),('configurations',U8)]
class Version(C.Structure):
    _fields_=[('major',U16),('minor',U16),('micro',U16),('nano',U16),('rc',P),('describe',P)]

class Session:
    def __init__(self,o,cancel=None):
        self.handle=None;self.context=None;self.devices=None;self.list_freed=False;self.unknown=False;self.claimed=False;self.commands_attempted=False;self.closed=False;self.sequence=0;self.trace=None;self.failure=None;self.api={};self.cancel=cancel;self.o=o
        self.report=self.empty_report()
        try:
            if not isinstance(o,dict) or set(o)!={'libraryPath','backend','firmware','selection','mode','closeTimeoutMs','leaseMs','exchangeTimeoutMs','pollIntervalMs'}:raise Failure('input')
            if sys.platform not in ('win32','linux','darwin') or sys.byteorder!='little' or C.sizeof(P)!=8 or C.sizeof(I)!=4 or C.sizeof(C.c_ssize_t)!=8 or C.sizeof(Descriptor)!=18:raise Failure('backend-version')
            if o['backend']!='libusb-1.0' or o['firmware']!='preloaded' or o['mode']!='zero-command-monitor':raise Failure('input')
            s=o['selection']
            if not isinstance(s,dict) or set(s)!={'busNumber','deviceAddress','portNumbers','languageId','serialDescriptor'}:raise Failure('input')
            integer(s['busNumber'],1,255);integer(s['deviceAddress'],1,127);integer(s['languageId'],1,65535)
            if not isinstance(s['portNumbers'],bytes) or not 1<=len(s['portNumbers'])<=7 or any(not 1<=p<=255 for p in s['portNumbers']):raise Failure('input')
            raw=s['serialDescriptor']
            if not isinstance(raw,bytes) or not 4<=len(raw)<=254 or len(raw)%2 or raw[:2]!=bytes([len(raw),3]):raise Failure('input')
            for key,lo,hi in [('closeTimeoutMs',100,30000),('leaseMs',1000,300000),('exchangeTimeoutMs',20,10000),('pollIntervalMs',1,20)]:integer(o[key],lo,hi)
            self.check_cancel();path=o['libraryPath']
            if not isinstance(path,str) or not os.path.isabs(path) or not os.path.isfile(path):raise Failure('backend-missing')
            try:self.library=C.WinDLL(path,winmode=0x1100) if sys.platform=='win32' else C.CDLL(path)
            except OSError:raise Failure('backend-missing')
            signatures={
                'libusb_get_version':(C.POINTER(Version),[]),
                'libusb_init_context':(I,[C.POINTER(P),P,I]),'libusb_exit':(None,[P]),
                'libusb_get_device_list':(C.c_ssize_t,[P,C.POINTER(C.POINTER(P))]),'libusb_free_device_list':(None,[C.POINTER(P),I]),
                'libusb_get_device_descriptor':(I,[P,C.POINTER(Descriptor)]),
                'libusb_get_bus_number':(U8,[P]),'libusb_get_device_address':(U8,[P]),'libusb_get_port_numbers':(I,[P,C.POINTER(U8),I]),
                'libusb_open':(I,[P,C.POINTER(P)]),'libusb_get_device':(P,[P]),'libusb_close':(None,[P]),
                'libusb_get_configuration':(I,[P,C.POINTER(I)]),'libusb_kernel_driver_active':(I,[P,I]),
                'libusb_claim_interface':(I,[P,I]),'libusb_release_interface':(I,[P,I]),
                'libusb_control_transfer':(I,[P,U8,U8,U16,U16,P,U16,C.c_uint]),
                'libusb_bulk_transfer':(I,[P,U8,P,I,C.POINTER(I),C.c_uint]),
            }
            for name,(result,args) in signatures.items():
                try:fn=getattr(self.library,name)
                except AttributeError:raise Failure('backend-version')
                fn.restype=result;fn.argtypes=args;self.api[name]=fn
            version=self.api['libusb_get_version']()
            if not version:raise Failure('backend-version')
            v=version.contents
            if v.major!=1 or v.minor!=0 or v.micro<27:raise Failure('backend-version')
            library_version={k:getattr(v,k) for k in ('major','minor','micro','nano')}
            context=P();result=self.api['libusb_init_context'](C.byref(context),None,0)
            if result!=0:self.unknown=bool(context.value);raise Failure('device',result,operation='libusb_init_context')
            if not context.value:self.unknown=True;raise Failure('backend-version')
            self.context=context
            devices=C.POINTER(P)();count=self.api['libusb_get_device_list'](context,C.byref(devices))
            if count<0:self.unknown=bool(devices);raise Failure('device',count,operation='libusb_get_device_list')
            self.devices=devices
            if count>128 or not devices:raise Failure('capacity')
            if devices[count]:raise Failure('format')
            matches=[]
            for index in range(count):
                self.check_cancel();device=devices[index]
                if not device:raise Failure('format')
                # Root hubs can legitimately have an empty port path. Do not
                # inspect descriptors/paths or open unrelated USB devices.
                if self.api['libusb_get_bus_number'](device)!=s['busNumber'] or self.api['libusb_get_device_address'](device)!=s['deviceAddress']:continue
                if self.path(device)=={k:s[k] for k in ('busNumber','deviceAddress','portNumbers')}:
                    d=self.descriptor(device)
                    if d['vendorId']!=0x403 or d['productId']!=0xcb48:raise Failure('ownership')
                    matches.append((device,d))
            if len(matches)!=1:raise Failure('ownership')
            device,before=matches[0];self.check_cancel();handle=P();result=self.api['libusb_open'](device,C.byref(handle))
            if result!=0:self.unknown=bool(handle.value);raise Failure('device',result,operation='libusb_open')
            if not handle.value:self.unknown=True;raise Failure('backend-version')
            self.handle=handle
            info=self.info()
            if info['descriptor']!=before or info['selection']!=s:raise Failure('ownership')
            self.api['libusb_free_device_list'](self.devices,1);self.devices=None;self.list_freed=True
            configuration=self.configuration()['configuration']
            if configuration==0:raise Failure('device')
            config=self.active_config(configuration,before['configurationCount'])
            kernel=self.api['libusb_kernel_driver_active'](handle,0)
            if kernel not in (0,-12):raise Failure('ownership' if kernel==1 else 'device',kernel,operation='libusb_kernel_driver_active')
            self.ok('libusb_claim_interface',handle,0);self.claimed=True
            alternate=self.control(0x81,10,0,0,1)
            if alternate!=b'\0':raise Failure('metadata')
            # Pinned normal-mode controls only. No SIO_RESET_SIO,DTR/RTS,
            # bitmode,auto-detach,set-configuration,alt-setting or firmware path.
            controls=[(9,1),(3,2),(4,8),(2,0),(0,1),(0,2)]
            for request,value in controls:self.control(0x40,request,value,0,0)
            startup=self.exchange()
            self.meta={'backend':'libusb-1.0','mode':o['mode'],'firmware':'preloaded','firmwareIdentityVerified':False,'selection':s,'openedDevice':info,'libraryVersion':library_version,'configurationDescriptor':config,'configuration':configuration,'interfaceNumber':0,'alternateSetting':0,'kernelDriverStatus':kernel,'startup':startup,'nativeWidths':{'pointer':8,'int':4,'ssize':8,'deviceDescriptor':18},'command':ZERO}
            self.rpc={'libusb_get_device_descriptor':self.info,'libusb_get_configuration':self.configuration}
        except Exception as error:
            self.capture(error);report=self.close()
            if isinstance(error,Failure):error.cleanup=report;raise
            raise Failure('backend',cleanup=report) from error

    def empty_report(self):
        return {'forced':False,'noHandleOpened':True,'handleCloseReturned':False,'nativeCloseAcknowledged':False,'interfaceClaimed':self.claimed,'interfaceReleased':False,'contextExitRequired':self.context is not None,'contextExitReturned':False,'deviceListFreeRequired':self.devices is not None,'deviceListFreeReturned':self.list_freed,'zeroCommandRequired':self.commands_attempted,'zeroWriteCompleted':False,'physicalStopAcknowledged':False,'errors':[]}
    def check_cancel(self):
        if self.cancel is not None and self.cancel.is_set():raise Failure('closed')
    def capture(self,error):
        self.failure={'code':error.code if isinstance(error,Failure) else 'backend',**({'nativeStatus':error.native_status} if isinstance(error,Failure) and error.native_status is not None else {}),**({'operation':error.operation} if isinstance(error,Failure) and error.operation else {}),**({'exchange':self.trace} if self.trace is not None else {})}
    def ok(self,name,*args):
        result=self.api[name](*args)
        if result!=0:raise Failure('device',result,operation=name)
    def path(self,device):
        ports=(U8*7)();n=self.api['libusb_get_port_numbers'](device,ports,7)
        if n<0:raise Failure('device',n,operation='libusb_get_port_numbers')
        if not 1<=n<=7:raise Failure('metadata')
        return {'busNumber':self.api['libusb_get_bus_number'](device),'deviceAddress':self.api['libusb_get_device_address'](device),'portNumbers':bytes(ports[:n])}
    def descriptor(self,device):
        d=Descriptor();self.ok('libusb_get_device_descriptor',device,C.byref(d))
        if d.length!=18 or d.kind!=1 or not 1<=d.configurations<=8 or not d.serialIndex:raise Failure('metadata')
        return {'vendorId':d.vendor,'productId':d.product,'serialIndex':d.serialIndex,'configurationCount':d.configurations,'raw':bytes(d)}
    def control(self,kind,request,value,index,length):
        buffer=(U8*max(1,length))();n=self.api['libusb_control_transfer'](self.handle,kind,request,value,index,buffer,length,100)
        if n<0:raise Failure('device',n,operation='libusb_control_transfer')
        if n>length:raise Failure('format')
        if length==0 and n!=0:raise Failure('format')
        return bytes(buffer[:n])
    def string(self,index,language):
        b=self.control(0x80,6,0x300|index,language,255)
        if len(b)<2 or len(b)>254 or len(b)%2 or b[:2]!=bytes([len(b),3]):raise Failure('metadata')
        return b
    def info(self):
        device=self.api['libusb_get_device'](self.handle)
        if not device:raise Failure('metadata')
        path=self.path(device);d=self.descriptor(device)
        if d['vendorId']!=0x403 or d['productId']!=0xcb48:raise Failure('ownership')
        languages=self.string(0,0);language=self.o['selection']['languageId']
        if language.to_bytes(2,'little') not in [languages[i:i+2] for i in range(2,len(languages),2)]:raise Failure('ownership')
        selected={**path,'languageId':language,'serialDescriptor':self.string(d['serialIndex'],language)}
        if selected!=self.o['selection']:raise Failure('ownership')
        return {'nativeStatus':0,'selection':selected,'descriptor':d,'languageDescriptor':languages}
    def configuration(self):
        value=I();self.ok('libusb_get_configuration',self.handle,C.byref(value))
        if not 1<=value.value<=255:raise Failure('metadata')
        return {'nativeStatus':0,'configuration':value.value}
    def active_config(self,value,count):
        selected=[]
        for index in range(count):
            header=self.control(0x80,6,0x200|index,0,9)
            if len(header)!=9 or header[:2]!=b'\x09\x02':raise Failure('metadata')
            length=int.from_bytes(header[2:4],'little')
            if not 9<=length<=4096:raise Failure('capacity')
            if header[5]!=value:continue
            raw=self.control(0x80,6,0x200|index,0,length)
            if len(raw)!=length or raw[:9]!=header:raise Failure('metadata')
            offset=0;active=False;seen=False;endpoints={};descriptors=0
            while offset<len(raw):
                if offset+2>len(raw) or raw[offset]<2 or offset+raw[offset]>len(raw):raise Failure('metadata')
                b=raw[offset:offset+raw[offset]];descriptors+=1
                if descriptors>256:raise Failure('capacity')
                if b[1]==4:
                    if len(b)!=9:raise Failure('metadata')
                    active=b[2]==0 and b[3]==0
                    if active:
                        if seen or b[4]!=2:raise Failure('metadata')
                        seen=True
                elif b[1]==5 and active:
                    if len(b)<7 or b[2] in endpoints or b[2] not in (0x81,2) or b[3]&3!=2 or int.from_bytes(b[4:6],'little')!=64:raise Failure('metadata')
                    endpoints[b[2]]=True
                offset+=len(b)
            if not seen or set(endpoints)!={0x81,2}:raise Failure('metadata')
            selected.append(raw)
        if len(selected)!=1:raise Failure('metadata')
        return selected[0]
    def transfer(self,endpoint,data,timeout):
        size=64 if endpoint==0x81 else len(data);buffer=(U8*size)()
        if endpoint==2:buffer[:]=data
        count=I();result=self.api['libusb_bulk_transfer'](self.handle,endpoint,buffer,size,C.byref(count),timeout)
        if not 0<=count.value<=size:raise Failure('format')
        return result,count.value,bytes(buffer[:count.value])
    def zero(self):
        self.commands_attempted=True;status,count,_=self.transfer(2,ZERO,50)
        if status!=0:raise Failure('device',status,operation='libusb_bulk_transfer:OUT')
        if count!=16:raise Failure('sequence',operation='libusb_bulk_transfer:OUT')
    def exchange(self):
        self.check_cancel();self.trace={'transfers':[],'command':ZERO};deadline=time.monotonic()+self.o['exchangeTimeoutMs']/1000
        transfers=[];data=bytearray();raw_bytes=0;calls=0
        def receive(phase,timeout):
            nonlocal raw_bytes,calls
            self.check_cancel()
            if time.monotonic()>=deadline:raise Failure('deadline')
            if calls>=256:raise Failure('capacity')
            started=time.monotonic();status,n,raw=self.transfer(0x81,b'',timeout);calls+=1;raw_bytes+=n
            item={'phase':phase,'nativeStatus':status,'raw':raw};transfers.append(item);self.trace['transfers'].append(item)
            if raw_bytes>8192:raise Failure('capacity')
            # Timeouts may contain bytes. Preserve them even when the status
            # is an error;never discard a timed-out partial transfer.
            if n==1:raise Failure('format')
            payload=raw[2:] if n else b''
            if status not in (0,-7):raise Failure('device',status,operation='libusb_bulk_transfer:IN')
            if not payload:
                remaining=self.o['pollIntervalMs']/1000-(time.monotonic()-started)
                if remaining>0:
                    if self.cancel is not None:self.cancel.wait(remaining)
                    else:time.sleep(remaining)
            return status,payload
        # Establish a quiet boundary without silently discarding stale payload.
        while True:
            status,payload=receive('preflight',1)
            if payload:raise Failure('sequence')
            if status==-7:break
        self.zero()
        while True:
            status,payload=receive('response',1 if data and len(data)%16==0 else 10)
            data.extend(payload)
            if len(data)>4096:raise Failure('capacity')
            if status==-7 and not payload and data and len(data)%16==0:
                frames=[bytes(data[i:i+16]) for i in range(0,len(data),16)]
                if not all(valid(p) for p in frames):raise Failure('format')
                self.sequence+=1;self.trace=None
                return {'exchange':self.sequence,'frames':frames,'transfers':transfers,'native':{'writeStatus':0,'writeBytes':16,'readCalls':calls,'usbBytesRead':raw_bytes,'payloadBytesRead':len(data)},'command':ZERO,'firmwareIdentityVerified':False}
    def close(self):
        if self.closed:return self.report
        self.closed=True;r=self.empty_report();r['noHandleOpened']=self.handle is None and not self.unknown
        def attempt(operation,call):
            try:call();return True
            except Exception as e:r['errors'].append({'operation':operation,'code':e.code if isinstance(e,Failure) else 'backend',**({'nativeStatus':e.native_status} if isinstance(e,Failure) and e.native_status is not None else {})});return False
        if self.handle is not None:
            if self.commands_attempted:r['zeroWriteCompleted']=attempt('libusb_bulk_transfer:OUT',self.zero)
            if self.claimed:
                def release():
                    result=self.api['libusb_release_interface'](self.handle,0);r['releaseStatus']=result
                    if result!=0:raise Failure('device',result)
                r['interfaceReleased']=attempt('libusb_release_interface',release)
            r['handleCloseReturned']=attempt('libusb_close',lambda:self.api['libusb_close'](self.handle));self.handle=None
        if self.devices is not None:r['deviceListFreeReturned']=attempt('libusb_free_device_list',lambda:self.api['libusb_free_device_list'](self.devices,1));self.devices=None
        if self.context is not None:r['contextExitReturned']=attempt('libusb_exit',lambda:self.api['libusb_exit'](self.context));self.context=None
        r['forced']=self.unknown or bool(r['errors']) or (not r['noHandleOpened'] and not r['handleCloseReturned'])
        if self.failure is not None:r['failure']=self.failure
        self.report=r;return r
