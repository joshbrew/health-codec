"""Independent SDK4.1.1 Windows-x64 nonemitting owner. Stdlib only.
All SDK calls run on the process main thread. Reader/watchdog touch no SDK
objects. No start/stop/reset/JSON/tracker/primitive/emission symbol is bound.
"""
import ctypes as C
import os
from pathlib import Path
import queue
import sys
import threading
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'transports'/'process'/'python'))
from health_wire import read,write,BigInt

PROFILE='ultraleap-haptics-4.1.1-windows-x64-hdk-rec192'
P=C.c_void_p
U8=C.c_uint8
U32=C.c_uint32
SZ=C.c_size_t
I32=C.c_int32
class Version(C.Structure):
    _fields_=[('version_string',P),('long_version_string',P),('build_date',P),('platform_name',P),('variant_name',P),('major_version',U32),('minor_version',U32),('patch_version',U32)]
class Failure(Exception):
    def __init__(self,code,status=None,operation=None,cleanup=None):self.code,self.native_status,self.operation,self.cleanup=code,status,operation,cleanup
def integer(value,lo,hi):
    if type(value) is not int or not lo<=value<=hi:raise Failure('input')
    return value
def byte_string(value,limit):
    if type(value) is not bytes or not 1<=len(value)<limit or 0 in value:raise Failure('input')
    return value

class Session:
    def __init__(self,o,cancel):
        self.o=o;self.cancel=cancel;self.context=None;self.handle=None;self.list=None;self.list_count=0;self.list_freed=False;self.list_unknown=False;self.list_free_attempted=False;self.unknown=False;self.verified=False;self.closed=False;self.trace=None;self.failure=None;self.sequence=0;self.functions={};self.report=self.empty_report()
        try:
            if not isinstance(o,dict) or set(o)!={'libraryPath','profile','selection','mode','historyMode','historyCapacity','stringLimitBytes','closeTimeoutMs','leaseMs'}:raise Failure('input')
            if sys.platform!='win32' or sys.byteorder!='little' or C.sizeof(P)!=8 or C.sizeof(SZ)!=8 or C.sizeof(I32)!=4 or C.sizeof(C.c_bool)!=1 or C.sizeof(Version)!=56 or o['profile']!=PROFILE:raise Failure('backend-version')
            if o['mode']!='nonemitting-monitor' or o['historyMode'] not in ('peek','consume'):raise Failure('input')
            for key,lo,hi in [('historyCapacity',1,4096),('stringLimitBytes',32,4096),('closeTimeoutMs',100,30000),('leaseMs',1000,300000)]:integer(o[key],lo,hi)
            s=o['selection']
            if not isinstance(s,dict):raise Failure('input')
            if s.get('kind')=='device':
                if set(s)!={'kind','candidateIndex','identifier','modelName','serialNumber'}:raise Failure('input')
                integer(s['candidateIndex'],0,127);byte_string(s['identifier'],o['stringLimitBytes'])
            elif s.get('kind')=='sdk-mock':
                if set(s)!={'kind','modelName','serialNumber'}:raise Failure('input')
            else:raise Failure('input')
            byte_string(s['modelName'],o['stringLimitBytes']);byte_string(s['serialNumber'],o['stringLimitBytes']);self.check_cancel()
            path=o['libraryPath']
            if not isinstance(path,str) or not os.path.isabs(path) or not os.path.isfile(path):raise Failure('backend-missing')
            try:self.library=C.CDLL(path,winmode=0x1100)
            except OSError:raise Failure('backend-missing')
            signatures={
                'ulh_get_version_info':(C.POINTER(Version),[]),
                'ulh_init':(I32,[C.POINTER(P)]),'ulh_exit':(I32,[P]),
                'ulh_device_info_make_list':(I32,[P,C.POINTER(C.POINTER(P)),C.POINTER(SZ)]),
                'ulh_device_info_free_list':(I32,[C.POINTER(P),SZ,U8]),
                'ulh_device_open':(I32,[P,C.POINTER(P)]),'ulh_device_get_info':(P,[P]),'ulh_device_close':(I32,[P]),
                'ulh_device_mock_create':(I32,[P,P,P,C.POINTER(P)]),
                'ulh_device_info_is_mock':(I32,[P,C.POINTER(U8)]),'ulh_device_is_mock':(I32,[P,C.POINTER(U8)]),
                'ulh_device_info_get_connection_type':(U32,[P]),'ulh_device_is_connected':(U8,[P]),
                'ulh_device_get_identifier':(P,[P]),'ulh_device_get_model_name':(P,[P]),'ulh_device_get_serial_number':(P,[P]),
                'ulh_device_get_firmware_versions':(I32,[P,P]),'ulh_device_get_control_point_update_frequency':(I32,[P,C.POINTER(U32)]),
                'ulh_device_get_recent_control_point':(I32,[P,P]),
                'ulh_device_get_control_point_history':(I32,[P,P,C.POINTER(SZ)]),
                'ulh_device_consume_control_point_history':(I32,[P,P,C.POINTER(SZ)]),
                'ulh_device_clear_control_point_history':(I32,[P]),
                'ulh_device_get_control_point_history_max_size':(I32,[P,C.POINTER(SZ)]),
                'ulh_device_set_control_point_history_max_size':(I32,[P,SZ]),
                'ulh_device_hape_get_version':(I32,[P,C.POINTER(U8)]),
                'ulh_device_hape_is_supported':(I32,[P,C.POINTER(U8)]),'ulh_device_hape_is_emitting':(I32,[P,C.POINTER(U8)]),
            }
            for name,(result,args) in signatures.items():
                try:fn=getattr(self.library,name)
                except AttributeError:raise Failure('backend-version')
                fn.restype=result;fn.argtypes=args;self.functions[name]=fn
            version=self.version();context=P();status=self.functions['ulh_init'](C.byref(context))
            if status!=0:self.unknown=bool(context.value);raise Failure('device',status,'ulh_init')
            if not context.value:self.unknown=True;raise Failure('backend-version')
            self.context=context;self.check_cancel()
            handle=P()
            if s['kind']=='sdk-mock':
                model=C.create_string_buffer(s['modelName']);serial=C.create_string_buffer(s['serialNumber']);status=self.functions['ulh_device_mock_create'](context,model,serial,C.byref(handle))
                operation='ulh_device_mock_create'
            else:
                devices=C.POINTER(P)();count=SZ();status=self.functions['ulh_device_info_make_list'](context,C.byref(devices),C.byref(count))
                if status!=0:self.list_unknown=bool(devices);raise Failure('device',status,'ulh_device_info_make_list')
                self.list=devices if devices else None;self.list_count=count.value
                if count.value>128:raise Failure('capacity')
                if (count.value and not devices) or s['candidateIndex']>=count.value:raise Failure('ownership')
                candidate=devices[s['candidateIndex']]
                if not candidate:raise Failure('metadata')
                self.check_cancel();status=self.functions['ulh_device_open'](candidate,C.byref(handle));operation='ulh_device_open'
            if status!=0:self.unknown=bool(handle.value);raise Failure('device',status,operation)
            if not handle.value:self.unknown=True;raise Failure('backend-version')
            self.handle=handle;identity=self.identity()
            if identity['modelName']!=s['modelName'] or identity['serialNumber']!=s['serialNumber'] or (s['kind']=='device' and identity['identifier']!=s['identifier']) or identity['isMock']!=(s['kind']=='sdk-mock'):
                self.trace={'identity':identity};raise Failure('ownership')
            self.verified=True;self.expected_identity=identity
            self.free_list()
            self.guard()
            supported=self.boolean('ulh_device_hape_is_supported');hape=self.u8('ulh_device_hape_get_version')
            if not supported or hape!=3:raise Failure('unsupported')
            self.meta={'profile':PROFILE,'mode':o['mode'],'selection':s,'identity':identity,'selectionVerified':True,'physicalIdentityVerified':False,'libraryVersion':version,'firmware':self.firmware(),'controlPointUpdateFrequency':self.frequency(),'historyMaximum':self.maximum(),'historyCapacity':o['historyCapacity'],'historyMode':o['historyMode'],'hapeVersion':hape,'hapeSupported':supported,'emitting':False,'emissionEnabledByOwner':False,'nativeWidths':{'pointer':8,'sizeT':8,'status':4,'bool':1,'versionInfo':56}}
            self.guard()
        except Exception as e:
            self.capture(e);report=self.close()
            if isinstance(e,Failure):e.cleanup=report;raise
            raise Failure('backend',cleanup=report) from e

    def check_cancel(self):
        if self.cancel.is_set():raise Failure('closed')
    def capture(self,e):
        self.failure={'code':e.code if isinstance(e,Failure) else 'backend',**({'nativeStatus':e.native_status} if isinstance(e,Failure) and e.native_status is not None else {}),**({'operation':e.operation} if isinstance(e,Failure) and e.operation else {}),**(self.trace or {})}
    def ok(self,name,*args):
        status=self.functions[name](*args)
        if status!=0:raise Failure('device',status,name)
    def string(self,pointer):
        if not pointer:raise Failure('metadata')
        value=bytearray()
        # Do not read an entire maximum-sized page past a short C string.
        for i in range(self.o['stringLimitBytes']):
            byte=C.string_at(pointer+i,1)
            if byte==b'\0':
                if not value:raise Failure('metadata')
                return bytes(value)
            value.extend(byte)
        raise Failure('capacity')
    def version(self):
        p=self.functions['ulh_get_version_info']()
        if not p:raise Failure('backend-version')
        v=p.contents;result={k:self.string(getattr(v,k)) for k in ('version_string','long_version_string','build_date','platform_name','variant_name')}
        result.update({k:getattr(v,k) for k in ('major_version','minor_version','patch_version')})
        expected={'version_string':b'4.1.1','long_version_string':b'4.1.1-Windows-Win64','build_date':b'2023-09-19','platform_name':b'Windows-Win64','variant_name':b'Public','major_version':4,'minor_version':1,'patch_version':1}
        if result!=expected:raise Failure('backend-version')
        return result
    def boolean(self,name,handle=None):
        value=U8();self.ok(name,self.handle if handle is None else handle,C.byref(value))
        if value.value not in (0,1):raise Failure('metadata')
        return bool(value.value)
    def u8(self,name):
        value=U8();self.ok(name,self.handle,C.byref(value));return value.value
    def identity(self):
        info=self.functions['ulh_device_get_info'](self.handle)
        if not info:raise Failure('metadata')
        mock=self.boolean('ulh_device_is_mock');info_mock=self.boolean('ulh_device_info_is_mock',info)
        if mock!=info_mock:raise Failure('metadata')
        connected=self.functions['ulh_device_is_connected'](self.handle)
        if connected not in (0,1):raise Failure('metadata')
        return {'identifier':self.string(self.functions['ulh_device_get_identifier'](self.handle)),'modelName':self.string(self.functions['ulh_device_get_model_name'](self.handle)),'serialNumber':self.string(self.functions['ulh_device_get_serial_number'](self.handle)),'isMock':mock,'connected':bool(connected),'connectionType':self.functions['ulh_device_info_get_connection_type'](info)}
    def guard(self):
        self.check_cancel()
        if not self.verified:raise Failure('ownership')
        identity=self.identity()
        if not identity['connected'] or identity!=self.expected_identity:self.trace={**(self.trace or {}),'identity':identity};raise Failure('ownership')
        emitting=self.boolean('ulh_device_hape_is_emitting')
        if emitting:self.trace={**(self.trace or {}),'emitting':True};raise Failure('ownership',0,'ulh_device_hape_is_emitting')
    def firmware(self):
        buffer=(U8*72)();status=self.functions['ulh_device_get_firmware_versions'](self.handle,buffer)
        self.trace={'firmwareFailure':{'nativeStatus':status,'rawBuffer':bytes(buffer)}}
        if status!=0:raise Failure('device',status,'ulh_device_get_firmware_versions')
        self.trace=None;return bytes(buffer)
    def frequency(self):
        value=U32();self.ok('ulh_device_get_control_point_update_frequency',self.handle,C.byref(value));return value.value
    def maximum(self):
        value=SZ();self.ok('ulh_device_get_control_point_history_max_size',self.handle,C.byref(value));return BigInt(value.value)
    def history(self,method,count):
        integer(count,1,self.o['historyCapacity']);buffer=(U8*(count*36))();written=SZ(count);status=self.functions[method](self.handle,buffer,C.byref(written))
        self.trace={'historyFailure':{'method':method,'nativeStatus':status,'requestedCount':count,'returnedCount':BigInt(written.value),'rawBuffer':bytes(buffer)}}
        if status!=0:raise Failure('device',status,method)
        if written.value>count:raise Failure('capacity',status,method)
        self.guard()
        self.sequence+=1;self.trace=None
        return {'nativeStatus':0,'sequence':self.sequence,'method':method,'requestedCount':count,'writtenCount':written.value,'raw':bytes(buffer[:written.value*36])}
    def dispatch(self,method,args):
        self.trace=None;self.guard()
        if method in ('read','ulh_device_get_control_point_history','ulh_device_consume_control_point_history'):
            if not isinstance(args,dict) or set(args)-{'count'}:raise Failure('input')
            selected='ulh_device_'+('consume' if self.o['historyMode']=='consume' else 'get')+'_control_point_history' if method=='read' else method
            return self.history(selected,args.get('count',self.o['historyCapacity']))
        if method=='ulh_device_set_control_point_history_max_size':
            if not isinstance(args,dict) or set(args)!={'maxSize'}:raise Failure('input')
            n=integer(args['maxSize'],0,4096);self.ok(method,self.handle,n);return {'nativeStatus':0,'maxSize':BigInt(n)}
        if args!={}:raise Failure('input')
        if method=='ulh_device_clear_control_point_history':self.ok(method,self.handle);return {'nativeStatus':0}
        if method=='ulh_get_version_info':return {'version':self.version()}
        if method=='ulh_device_get_firmware_versions':return {'nativeStatus':0,'raw':self.firmware()}
        if method=='ulh_device_get_recent_control_point':
            buffer=(U8*36)();status=self.functions[method](self.handle,buffer);self.trace={'recentFailure':{'nativeStatus':status,'rawBuffer':bytes(buffer)}}
            if status!=0:raise Failure('device',status,method)
            self.guard()
            self.trace=None;return {'nativeStatus':0,'raw':bytes(buffer)}
        if method=='ulh_device_get_control_point_history_max_size':return {'nativeStatus':0,'maxSize':self.maximum()}
        if method=='ulh_device_get_control_point_update_frequency':return {'nativeStatus':0,'frequency':self.frequency()}
        if method in ('ulh_device_is_mock','ulh_device_hape_is_supported','ulh_device_hape_is_emitting'):return {'nativeStatus':0,'value':self.boolean(method)}
        if method=='ulh_device_hape_get_version':return {'nativeStatus':0,'version':self.u8(method)}
        if method=='ulh_device_is_connected':
            value=self.functions[method](self.handle)
            if value not in (0,1):raise Failure('metadata')
            return {'value':bool(value)}
        if method=='identity':return {'identity':self.identity()}
        if method=='ulh_device_info_get_connection_type':return {'value':self.identity()['connectionType']}
        if method=='ulh_device_info_is_mock':return {'nativeStatus':0,'value':self.identity()['isMock']}
        if method in ('ulh_device_get_identifier','ulh_device_get_model_name','ulh_device_get_serial_number'):return {'raw':self.string(self.functions[method](self.handle))}
        raise Failure('input')
    def free_list(self):
        if self.list is None:return
        self.list_free_attempted=True;status=self.functions['ulh_device_info_free_list'](self.list,self.list_count,1)
        if status!=0:self.list_unknown=True;raise Failure('device',status,'ulh_device_info_free_list')
        self.list=None;self.list_freed=True
    def empty_report(self):
        return {'forced':False,'noHandleOpened':True,'unknownOwnership':self.unknown or self.list_unknown,'selectionVerified':self.verified,'nonemittingRequired':self.verified,'nonemittingObserved':False,'emissionEnabledByOwner':False,'emittingAtClose':None,'handleClosed':False,'contextExitRequired':self.context is not None,'contextClosed':False,'listFreeRequired':self.list is not None,'listFreed':self.list_freed,'physicalStopAcknowledged':False,'errors':[]}
    def close(self):
        if self.closed:return self.report
        self.closed=True;r=self.empty_report();r['noHandleOpened']=self.handle is None and not self.unknown
        def attempt(name,call):
            try:call();return True
            except Exception as e:r['errors'].append({'operation':name,'code':e.code if isinstance(e,Failure) else 'backend',**({'nativeStatus':e.native_status} if isinstance(e,Failure) and e.native_status is not None else {})});return False
        if self.handle is not None:
            if self.verified:
                def observe():
                    b=U8();status=self.functions['ulh_device_hape_is_emitting'](self.handle,C.byref(b));r['emissionQueryStatus']=status
                    if status!=0:raise Failure('device',status)
                    if b.value not in (0,1):raise Failure('metadata')
                    r['emittingAtClose']=bool(b.value);r['nonemittingObserved']=b.value==0
                attempt('ulh_device_hape_is_emitting',observe)
            def device_close():
                status=self.functions['ulh_device_close'](self.handle);r['closeStatus']=status
                if status!=0:raise Failure('device',status)
            r['handleClosed']=attempt('ulh_device_close',device_close)
            if r['handleClosed']:self.handle=None
        if self.list is not None and not self.list_free_attempted:r['listFreed']=attempt('ulh_device_info_free_list',self.free_list)
        if self.context is not None and self.handle is None and not self.unknown and not self.list_unknown and self.list is None:
            def context_exit():
                status=self.functions['ulh_exit'](self.context);r['contextExitStatus']=status
                if status!=0:raise Failure('device',status)
            r['contextClosed']=attempt('ulh_exit',context_exit)
            if r['contextClosed']:self.context=None
        r['forced']=self.unknown or self.list_unknown or bool(r['errors']) or (not r['noHandleOpened'] and not r['handleClosed']) or (r['contextExitRequired'] and not r['contextClosed']) or (r['nonemittingRequired'] and not r['nonemittingObserved'])
        if self.failure is not None:r['failure']=self.failure
        self.report=r;return r

def main():
    wire=os.fdopen(os.dup(sys.stdout.fileno()),'wb',buffering=0);os.dup2(sys.stderr.fileno(),sys.stdout.fileno());pipe=os.fdopen(os.dup(sys.stdin.fileno()),'rb',buffering=0)
    session=None;done=threading.Event();armed=threading.Event();cancel=threading.Event()
    def arm(grace):
        cancel.set()
        if armed.is_set():return
        armed.set()
        def watchdog():
            if not done.wait(grace/1000):os._exit(1)
        threading.Thread(target=watchdog,daemon=True).start()
    try:
        first=read(pipe,65536)
        if not isinstance(first,dict) or first.get('method')!='init':raise Failure('input')
        integer(first.get('id'),1,2147483647);o=first.get('args')
        if not isinstance(o,dict):raise Failure('input')
        grace=integer(o.get('closeTimeoutMs'),100,30000);commands=queue.Queue(maxsize=1)
        def reader():
            try:
                while True:
                    request=read(pipe,65536);terminal=request is None or not isinstance(request,dict) or request.get('method')=='close'
                    if terminal:arm(grace)
                    try:commands.put_nowait(request)
                    except queue.Full:arm(grace);return
                    if terminal:return
            except Exception:
                arm(grace)
                try:commands.put_nowait(None)
                except queue.Full:pass
        threading.Thread(target=reader,daemon=True).start();session=Session(o,cancel);write(wire,{'id':first['id'],'value':session.meta})
        while True:
            try:request=commands.get(timeout=o['leaseMs']/1000)
            except queue.Empty:arm(grace);raise Failure('deadline')
            if not isinstance(request,dict):raise Failure('closed')
            integer(request.get('id'),1,2147483647)
            if request.get('method')=='close':write(wire,{'id':request['id'],'value':session.close()});session=None;break
            value=session.dispatch(request.get('method'),request.get('args'));write(wire,{'id':request['id'],'value':value},262144)
    except Exception as e:
        cleanup=getattr(e,'cleanup',None)
        if session:
            session.capture(e)
            try:cleanup=session.close()
            except Exception:pass
            session=None
        try:write(wire,{'type':'failed','error':{'code':e.code if isinstance(e,Failure) else 'backend',**({'nativeStatus':e.native_status} if isinstance(e,Failure) and e.native_status is not None else {})},**({'cleanup':cleanup} if cleanup is not None else {})},262144)
        except Exception:pass
    finally:
        if session:
            try:session.close()
            except Exception:pass
        wire.close();done.set()
if __name__=='__main__':main()
