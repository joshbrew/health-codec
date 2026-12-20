"""Stdlib process host for our separately compiled native HD monitor.
Only native C++ is passed to hdScheduleSynchronous. This module never creates
a ctypes callback or starts a servo loop. SDK/interpreter/compiler are explicit.
"""
import ctypes as C
import json
import os
from pathlib import Path
import queue
import sys
import threading

sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'transports'/'process'/'python'))
from health_wire import read,write

class Failure(Exception):
    def __init__(self,code,cleanup=None): self.code,self.cleanup=code,cleanup

def integer(v,lo,hi):
    if type(v) is not int or not lo<=v<=hi: raise Failure('input')
    return v

class Request(C.Structure): _fields_=[('parameter',C.c_uint32),('accessor',C.c_uint32),('count',C.c_uint32)]
class Error(C.Structure): _fields_=[('errorCode',C.c_uint32),('internalErrorCode',C.c_int32),('hHD',C.c_uint32),('readIndex',C.c_int32),('stage',C.c_uint32)]
class Errors(C.Structure): _fields_=[('count',C.c_uint32),('complete',C.c_uint32),('entries',Error*64)]
class Value(C.Structure): _fields_=[('count',C.c_uint32),('bytes',C.c_uint32),('numbers',C.c_double*16),('integers',C.c_int64*16),('text',C.c_uint8*1024)]
class Batch(C.Structure): _fields_=[('handle',C.c_uint32),('callbackCount',C.c_uint32),('frameEntered',C.c_uint32),('frameEnded',C.c_uint32),('count',C.c_uint32),('errors',Errors),('values',Value*49)]
class Meta(C.Structure): _fields_=[('profile',C.c_uint32),('longBytes',C.c_uint32),('handle',C.c_uint32),('calibration',C.c_uint32),('serialBytes',C.c_uint32),('versionBytes',C.c_uint32),('serial',C.c_uint8*1024),('version',C.c_uint8*1024)]
class Close(C.Structure): _fields_=[('noHandleOpened',C.c_uint32),('forceOff',C.c_uint32),('deviceDisabled',C.c_uint32),('errors',Errors)]
PLAN=json.loads((Path(__file__).parent/'read-plan.json').read_text())
CONTRACT=json.loads((Path(__file__).parent/'contract.json').read_text())['contract'].encode('ascii')
ACCESSORS=['hdGetBooleanv','hdGetIntegerv','hdGetFloatv','hdGetDoublev','hdGetLongv','hdGetString']
PROFILES=['windows-3.5.0-x64','linux-3.4-0-amd64']

def error_list(value,index=None):
    if value.count>64 or value.complete not in (0,1): raise Failure('format')
    return [{key:getattr(e,key) for key in ('errorCode','internalErrorCode','hHD','readIndex','stage')} for e in value.entries[:value.count] if index is None or e.readIndex in (-1,index)]

def report(value):
    errors=error_list(value.errors)
    return {'noHandleOpened':bool(value.noHandleOpened),'forceOffAcknowledged':bool(value.forceOff),'handleClosed':bool(value.deviceDisabled),'errors':errors,'errorsComplete':bool(value.errors.complete),'forced':not value.noHandleOpened and (not value.forceOff or not value.deviceDisabled or not value.errors.complete or bool(errors))}

class Session:
    def __init__(self,o):
        self.closed=False
        self.lib=None
        self.open_attempted=False
        self.frame_failure=None
        self.report={'forced':False,'noHandleOpened':True,'forceOffAcknowledged':False,'handleClosed':False,'errors':[],'errorsComplete':True}
        if not isinstance(o,dict) or set(o)!={'libraryPath','bridgeLibraryPath','profile','selection','mode','reads','leaseMs','closeTimeoutMs'}: raise Failure('input',self.report)
        if o['mode']!='stopped-scheduler-monitor' or o['profile'] not in PROFILES: raise Failure('input',self.report)
        if sys.platform not in ('win32','linux') or C.sizeof(C.c_void_p)!=8 or o['profile']!=PROFILES[0 if sys.platform=='win32' else 1]: raise Failure('backend-version',self.report)
        for key in ('libraryPath','bridgeLibraryPath'):
            if not isinstance(o[key],str) or not os.path.isabs(o[key]) or not os.path.isfile(o[key]): raise Failure('backend-missing',self.report)
        selection=o['selection']
        if not isinstance(selection,dict) or set(selection)!={'configName','serialNumber'} or not isinstance(selection['configName'],str) or not 1<=len(selection['configName'].encode('utf8'))<=1024 or '\0' in selection['configName'] or not isinstance(selection['serialNumber'],bytes) or not 1<=len(selection['serialNumber'])<=1024: raise Failure('input',self.report)
        integer(o['leaseMs'],1000,300000);integer(o['closeTimeoutMs'],1,30000)
        self.o=o
        self.selected=self.validate_reads(o['reads'])
        try:
            # CDLL uses our cdecl bridge,not the vendor's platform calling convention.
            self.lib=C.CDLL(o['bridgeLibraryPath'],winmode=0x1100) if sys.platform=='win32' else C.CDLL(o['bridgeLibraryPath'])
            self.lib.hc_oh_contract.argtypes=[];self.lib.hc_oh_contract.restype=C.c_char_p
            if self.lib.hc_oh_contract()!=CONTRACT:raise Failure('backend-version')
            self.lib.hc_oh_sizeof.argtypes=[C.c_uint32];self.lib.hc_oh_sizeof.restype=C.c_uint32
            self.lib.hc_oh_profile.argtypes=[];self.lib.hc_oh_profile.restype=C.c_uint32
            for i,struct in enumerate((Request,Batch,Meta,Close)):
                if self.lib.hc_oh_sizeof(i)!=C.sizeof(struct): raise Failure('backend-version')
            if self.lib.hc_oh_profile()!=PROFILES.index(o['profile'])+1: raise Failure('backend-version')
            self.lib.hc_oh_open.argtypes=[C.c_char_p,C.c_char_p,C.POINTER(C.c_uint8),C.c_uint32,C.POINTER(Meta),C.POINTER(Close)];self.lib.hc_oh_open.restype=C.c_int
            self.lib.hc_oh_read.argtypes=[C.POINTER(Request),C.c_uint32,C.POINTER(Batch)];self.lib.hc_oh_read.restype=C.c_int
            self.lib.hc_oh_close.argtypes=[C.POINTER(Close)];self.lib.hc_oh_close.restype=C.c_int
            native=Meta();cleanup=Close();serial=(C.c_uint8*len(selection['serialNumber'])).from_buffer_copy(selection['serialNumber'])
            self.open_attempted=True
            result=self.lib.hc_oh_open(o['libraryPath'].encode('utf8'),selection['configName'].encode('utf8'),serial,len(serial),C.byref(native),C.byref(cleanup))
            if result:
                self.report=report(cleanup);self.closed=True
                raise Failure({1:'input',2:'ownership',3:'backend-missing',5:'device'}.get(result,'backend'),self.report)
            if native.serialBytes>1024 or not 1<=native.versionBytes<=1024: raise Failure('metadata')
            self.meta={'profile':o['profile'],'longBytes':native.longBytes,'deviceHandle':native.handle,'serialNumber':bytes(native.serial[:native.serialBytes]),'sdkVersionString':bytes(native.version[:native.versionBytes]),'calibrationStatus':native.calibration,'mode':o['mode'],'forceOffAcknowledged':True,'schedulerStarted':False,'reads':o['reads']}
        except Exception as e:
            cleanup=self.close()
            if isinstance(e,Failure): e.cleanup=cleanup;raise
            raise Failure('backend',cleanup) from e

    def validate_reads(self,rows):
        if not isinstance(rows,list) or not 1<=len(rows)<=49: raise Failure('input')
        result=[];seen=set()
        for row in rows:
            if not isinstance(row,dict) or set(row)!={'parameter','accessor','count'}: raise Failure('input')
            spec=next((p for p in PLAN if p['parameter']==row['parameter']),None)
            if spec is None or self.o['profile'] not in spec['profiles'] or row['parameter'] in seen or row['accessor'] not in spec['accessors']: raise Failure('input')
            integer(row['count'],0,16)
            if (row['count']!=0 if spec['kind']=='bytes' else row['count'] not in spec['lengths']): raise Failure('input')
            seen.add(row['parameter']);result.append((row,PLAN.index(spec),spec))
        return result

    def read(self,parameters):
        if not isinstance(parameters,list) or not 1<=len(parameters)<=49 or any(type(p) is not str for p in parameters) or len(set(parameters))!=len(parameters): raise Failure('input')
        chosen=[]
        for name in parameters:
            found=next((r for r in self.selected if r[0]['parameter']==name),None)
            if found is None: raise Failure('unsupported')
            chosen.append(found)
        requests=(Request*len(chosen))(*[Request(index,ACCESSORS.index(row['accessor']),row['count']) for row,index,spec in chosen]);batch=Batch()
        status=self.lib.hc_oh_read(requests,len(requests),C.byref(batch))
        if status or batch.callbackCount!=1 or batch.frameEntered!=1 or batch.frameEnded!=1 or batch.count!=len(chosen) or batch.handle!=self.meta['deviceHandle']:
            self.frame_failure={'nativeStatus':status,'callbackCount':batch.callbackCount,'frameEntered':bool(batch.frameEntered),'frameEnded':bool(batch.frameEnded),'errors':error_list(batch.errors),'errorsComplete':bool(batch.errors.complete)}
            raise Failure('device')
        receipts=[]
        for i,(row,index,spec) in enumerate(chosen):
            v=batch.values[i]
            if v.count!=row['count'] or v.bytes>1024: raise Failure('format')
            values=bytes(v.text[:v.bytes]) if spec['kind']=='bytes' else list(v.integers[:v.count]) if spec['kind']=='long' else list(v.numbers[:v.count])
            # Python integers become exact health-wire bigints only above safe JS
            # range. The core normalizes every HDlong to bigint losslessly.
            receipts.append({'profile':self.o['profile'],'deviceHandle':batch.handle,'accessor':row['accessor'],'values':values,'errors':error_list(batch.errors,i),'errorsComplete':bool(batch.errors.complete),'nativeFrame':{'callbackCount':batch.callbackCount,'frameEntered':True,'frameEnded':True,'schedulerStarted':False}})
        return receipts

    def close(self):
        if self.closed:return self.report
        self.closed=True
        if self.lib and self.open_attempted:
            value=Close()
            try:self.lib.hc_oh_close(C.byref(value));self.report=report(value)
            except Exception:self.report={'forced':True,'noHandleOpened':False,'forceOffAcknowledged':False,'handleClosed':False,'errors':[],'errorsComplete':False}
        if self.frame_failure is not None:self.report['frameFailure']=self.frame_failure
        return self.report

def main():
    # Preserve the wire FD before routing native printf output to bounded stderr.
    wire=os.fdopen(os.dup(sys.stdout.fileno()),'wb',buffering=0)
    os.dup2(sys.stderr.fileno(),sys.stdout.fileno())
    pipe=os.fdopen(os.dup(sys.stdin.fileno()),'rb',buffering=0)
    session=None;done=threading.Event();armed=threading.Event()
    def arm(grace):
        if armed.is_set():return
        armed.set()
        def watchdog():
            if not done.wait(grace/1000):os._exit(1)
        threading.Thread(target=watchdog,daemon=True).start()
    try:
        first=read(pipe,65536)
        if not isinstance(first,dict) or first.get('method')!='init':raise Failure('input')
        integer(first.get('id'),1,2147483647);options=first.get('args')
        if not isinstance(options,dict):raise Failure('input')
        grace=integer(options.get('closeTimeoutMs'),1,30000);commands=queue.Queue(maxsize=1)
        def reader():
            try:
                while True:
                    value=read(pipe,65536)
                    terminal=value is None or not isinstance(value,dict) or value.get('method')=='close'
                    if terminal:arm(grace)
                    commands.put(value)
                    if terminal:return
            except Exception:arm(grace);commands.put(None)
        threading.Thread(target=reader,daemon=True).start()
        session=Session(options);write(wire,{'id':first['id'],'value':session.meta})
        while True:
            try:request=commands.get(timeout=options['leaseMs']/1000)
            except queue.Empty:arm(grace);raise Failure('deadline')
            if request is None:raise Failure('closed')
            if not isinstance(request,dict):raise Failure('input')
            integer(request.get('id'),1,2147483647)
            if request.get('method')=='close':write(wire,{'id':request['id'],'value':session.close()});session=None;break
            args=request.get('args')
            if request.get('method')!='read' or not isinstance(args,dict) or set(args)!={'parameters'}:raise Failure('input')
            write(wire,{'id':request['id'],'value':session.read(args['parameters'])})
    except Exception as e:
        cleanup=getattr(e,'cleanup',None)
        if session:
            try:cleanup=session.close()
            except Exception:pass
            session=None
        try:write(wire,{'type':'failed','error':{'code':e.code if isinstance(e,Failure) else 'backend'},**({'cleanup':cleanup} if cleanup is not None else {})})
        except Exception:pass
    finally:
        if session:
            try:session.close()
            except Exception:pass
        wire.close();done.set()

if __name__=='__main__':main()
