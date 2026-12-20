"""Native owner entry and independent Windows D2XX implementation.
libusb is imported only when selected. Stdlib only;no libnifalcon.
All native calls run on this process's main thread. The reader/watchdog never
touch a driver handle. No firmware image,reset/bitmode/DTR or force setter.
"""
import ctypes as C
import os
from pathlib import Path
import sys
import time
sys.path.insert(0,str(Path(__file__).resolve().parent))
from runtime import Failure,integer,ZERO,valid,run
U32=C.c_uint32
P32=C.POINTER(U32)
HANDLE=C.c_void_p
DEVICE_ID=0x0403CB48
DESCRIPTION=b'FALCON HAPTIC'
def cstring(value):
    raw=bytes(value)
    if b'\0' not in raw:raise Failure('metadata')
    return raw.split(b'\0',1)[0]

class Session:
    def __init__(self,o,cancel=None):
        self.handle=None;self.closed=False;self.verified=False;self.configured=False;self.commands_attempted=False;self.unknown_open=False;self.sequence=0;self.api={};self.directory=None;self.failure=None;self.trace=None
        self.report={'forced':False,'noHandleOpened':True,'handleClosed':False,'zeroCommandRequired':False,'zeroWriteCompleted':False,'physicalStopAcknowledged':False,'errors':[]}
        if not isinstance(o,dict) or set(o)!={'libraryPath','backend','firmware','selection','mode','closeTimeoutMs','leaseMs','exchangeTimeoutMs','pollIntervalMs'}:raise Failure('input',cleanup=self.report)
        if sys.platform!='win32' or C.sizeof(HANDLE)!=8 or C.sizeof(C.c_ulong)!=4 or o['backend']!='ftd2xx-windows-x64':raise Failure('backend-version',cleanup=self.report)
        if o['firmware']!='preloaded' or o['mode']!='zero-command-monitor':raise Failure('input',cleanup=self.report)
        selection=o['selection']
        if not isinstance(selection,dict) or set(selection)!={'serialNumber'} or not isinstance(selection['serialNumber'],bytes) or not 1<=len(selection['serialNumber'])<=15 or 0 in selection['serialNumber']:raise Failure('input',cleanup=self.report)
        for key,lo,hi in [('closeTimeoutMs',100,30000),('leaseMs',1000,300000),('exchangeTimeoutMs',20,10000),('pollIntervalMs',1,20)]:integer(o[key],lo,hi)
        self.o=o;self.cancel=cancel;self.rpc={'FT_GetDeviceInfo':self.info,'FT_GetModemStatus':self.modem}
        try:
            self.check_cancel()
            path=o['libraryPath']
            if not isinstance(path,str) or not os.path.isabs(path) or not os.path.isfile(path):raise Failure('backend-missing')
            try:self.library=C.WinDLL(path,winmode=0x1100)
            except OSError:raise Failure('backend-missing')
            signatures={
                'FT_CreateDeviceInfoList':[P32],
                'FT_GetDeviceInfoDetail':[U32,P32,P32,P32,P32,HANDLE,HANDLE,C.POINTER(HANDLE)],
                'FT_OpenEx':[HANDLE,U32,C.POINTER(HANDLE)],
                'FT_GetDeviceInfo':[HANDLE,P32,P32,HANDLE,HANDLE,HANDLE],
                'FT_GetLibraryVersion':[P32],'FT_GetDriverVersion':[HANDLE,P32],
                'FT_SetBaudRate':[HANDLE,U32],'FT_SetLatencyTimer':[HANDLE,C.c_uint8],
                'FT_SetDataCharacteristics':[HANDLE,C.c_uint8,C.c_uint8,C.c_uint8],
                'FT_SetFlowControl':[HANDLE,C.c_uint16,C.c_uint8,C.c_uint8],
                'FT_SetTimeouts':[HANDLE,U32,U32],'FT_Purge':[HANDLE,U32],
                'FT_GetQueueStatus':[HANDLE,P32],'FT_GetModemStatus':[HANDLE,P32],
                'FT_Read':[HANDLE,HANDLE,U32,P32],'FT_Write':[HANDLE,HANDLE,U32,P32],
                'FT_Close':[HANDLE],
            }
            for name,args in signatures.items():
                try:fn=getattr(self.library,name)
                except AttributeError:raise Failure('backend-version')
                fn.argtypes=args;fn.restype=U32;self.api[name]=fn
            count=U32();self.ok('FT_CreateDeviceInfoList',C.byref(count))
            if count.value>128:raise Failure('capacity')
            matches=[]
            for i in range(count.value):
                flags,kind,identity,location=U32(),U32(),U32(),U32();serial=C.create_string_buffer(b'\xff'*16,16);description=C.create_string_buffer(b'\xff'*64,64);borrowed=HANDLE()
                self.ok('FT_GetDeviceInfoDetail',i,C.byref(flags),C.byref(kind),C.byref(identity),C.byref(location),serial,description,C.byref(borrowed))
                native_serial=cstring(serial)
                if native_serial==selection['serialNumber']:matches.append({'flags':flags.value,'type':kind.value,'id':identity.value,'locationId':location.value,'serialNumber':native_serial,'description':cstring(description),'borrowed':bool(borrowed.value)})
            if len(matches)!=1:raise Failure('ownership')
            selected=matches[0]
            if selected['id']!=DEVICE_ID or selected['description']!=DESCRIPTION or selected['flags']&1 or selected['borrowed']:raise Failure('ownership')
            self.check_cancel()
            opened=HANDLE();serial_buffer=C.create_string_buffer(selection['serialNumber'])
            result=self.api['FT_OpenEx'](serial_buffer,1,C.byref(opened))
            if result!=0:
                self.unknown_open=bool(opened.value)
                raise Failure('device',result,operation='FT_OpenEx')
            if not opened.value:self.unknown_open=True;raise Failure('backend-version')
            self.handle=opened
            info=self.info()
            if info['serialNumber']!=selection['serialNumber'] or info['id']!=DEVICE_ID or info['description']!=DESCRIPTION or info['type']!=selected['type']:raise Failure('ownership')
            self.verified=True
            version=U32();self.ok('FT_GetLibraryVersion',C.byref(version));library_version=version.value
            self.ok('FT_GetDriverVersion',self.handle,C.byref(version));driver_version=version.value
            self.ok('FT_SetTimeouts',self.handle,5,50)
            self.ok('FT_SetBaudRate',self.handle,1456312)
            self.ok('FT_SetLatencyTimer',self.handle,1)
            self.ok('FT_SetDataCharacteristics',self.handle,8,0,0)
            self.ok('FT_SetFlowControl',self.handle,0,0,0)
            before=self.queued();self.ok('FT_Purge',self.handle,3)
            if self.queued()!=0:raise Failure('sequence')
            self.configured=True
            # Explicitly documented startup liveness exchange,never a hidden
            # isFirmwareLoaded probe or a firmware loader. Retain its raw data.
            startup=self.exchange()
            self.meta={'backend':o['backend'],'mode':o['mode'],'firmware':'preloaded','firmwareIdentityVerified':False,'selection':{k:v for k,v in selected.items() if k!='borrowed'},'openedDevice':info,'libraryVersion':library_version,'driverVersion':driver_version,'purgedStartupRxBytes':before,'startup':startup,'nativeWidths':{'pointer':8,'dword':4,'status':4},'command':ZERO}
        except Exception as error:
            self.capture(error)
            report=self.close()
            if isinstance(error,Failure):error.cleanup=report;raise
            raise Failure('backend',cleanup=report) from error

    def ok(self,name,*args):
        result=self.api[name](*args)
        if result!=0:raise Failure('device',result,operation=name)
        return result
    def check_cancel(self):
        if self.cancel is not None and self.cancel.is_set():raise Failure('closed')
    def capture(self,error):
        self.failure={'code':error.code if isinstance(error,Failure) else 'backend',**({'nativeStatus':error.native_status} if isinstance(error,Failure) and error.native_status is not None else {}),**({'operation':error.operation} if isinstance(error,Failure) and error.operation else {}),**({'exchange':self.trace} if self.trace is not None else {})}
    def info(self):
        kind,identity=U32(),U32();serial=C.create_string_buffer(b'\xff'*16,16);description=C.create_string_buffer(b'\xff'*64,64)
        self.ok('FT_GetDeviceInfo',self.handle,C.byref(kind),C.byref(identity),serial,description,None)
        return {'nativeStatus':0,'type':kind.value,'id':identity.value,'serialNumber':cstring(serial),'description':cstring(description)}
    def queued(self):
        count=U32();self.ok('FT_GetQueueStatus',self.handle,C.byref(count))
        if count.value>4096:raise Failure('capacity')
        return count.value
    def zero(self):
        # Only one fixed packet exists in this host. No caller can provide bytes.
        self.commands_attempted=True;written=U32();buffer=C.create_string_buffer(ZERO)
        result=self.api['FT_Write'](self.handle,buffer,16,C.byref(written))
        if result!=0:raise Failure('device',result,operation='FT_Write')
        if written.value!=16:raise Failure('sequence',operation='FT_Write')
        return written.value
    def exchange(self):
        if not self.configured:raise Failure('sequence')
        self.check_cancel()
        self.trace={'chunks':[],'command':ZERO}
        # Reject unsolicited/stale bytes instead of silently discarding them.
        if self.queued()!=0:raise Failure('sequence')
        self.zero();deadline=time.monotonic()+self.o['exchangeTimeoutMs']/1000
        data=bytearray();chunks=[];polls=0;read_calls=0
        while True:
            self.check_cancel()
            if time.monotonic()>=deadline:raise Failure('deadline')
            polls+=1;available=self.queued()
            if available:
                if len(data)+available>4096 or read_calls>=256:raise Failure('capacity')
                buffer=(C.c_uint8*available)();count=U32();self.ok('FT_Read',self.handle,buffer,available,C.byref(count));read_calls+=1
                if count.value>available:raise Failure('format')
                if count.value:
                    chunk=bytes(buffer[:count.value]);chunks.append(chunk);data.extend(chunk);self.trace['chunks'].append(chunk)
            # Preserve every received packet and any fragment until the exchange
            # is complete. Strict framing/no noise hiding on an owned driver link.
            if len(data)>=16 and len(data)%16==0 and self.queued()==0:
                frames=[bytes(data[i:i+16]) for i in range(0,len(data),16)]
                if not all(valid(p) for p in frames):raise Failure('format')
                self.sequence+=1
                self.trace=None
                return {'exchange':self.sequence,'frames':frames,'chunks':chunks,'native':{'writeStatus':0,'writeBytes':16,'readStatus':0,'readCalls':read_calls,'polls':polls,'bytesRead':len(data)},'command':ZERO,'firmwareIdentityVerified':False}
            time.sleep(self.o['pollIntervalMs']/1000)
    def modem(self):
        status=U32();self.ok('FT_GetModemStatus',self.handle,C.byref(status));return {'nativeStatus':0,'value':status.value}
    def close(self):
        if self.closed:return self.report
        self.closed=True
        report={'forced':False,'noHandleOpened':self.handle is None and not self.unknown_open,'handleClosed':False,'zeroCommandRequired':self.commands_attempted,'zeroWriteCompleted':False,'physicalStopAcknowledged':False,'errors':[]}
        if self.handle is not None:
            if self.commands_attempted:
                try:self.zero();report['zeroWriteCompleted']=True
                except Exception as e:report['errors'].append({'operation':'FT_Write','code':e.code if isinstance(e,Failure) else 'backend',**({'nativeStatus':e.native_status} if isinstance(e,Failure) and e.native_status is not None else {})})
            try:
                result=self.api['FT_Close'](self.handle);report['closeStatus']=result;report['handleClosed']=result==0
                if result!=0:report['errors'].append({'operation':'FT_Close','code':'device','nativeStatus':result})
            except Exception:report['errors'].append({'operation':'FT_Close','code':'backend'})
            self.handle=None
        report['forced']=self.unknown_open or (not report['noHandleOpened'] and (not report['handleClosed'] or (report['zeroCommandRequired'] and not report['zeroWriteCompleted'])))
        if self.failure is not None:report['failure']=self.failure
        self.report=report;return report

if __name__=='__main__':run(Session)
