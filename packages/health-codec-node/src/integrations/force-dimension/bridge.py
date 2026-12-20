"""Independent SDK3.17.7 DHD64-bit monitoring host. Stdlib only.
All SDK calls (including error capture/cleanup) run on this process's main thread.
The reader thread only handles bounded canonical-wire IPC;there is no servo loop.
"""
import ctypes as C
import os
from pathlib import Path
import queue
import sys
import threading

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'transports' / 'process' / 'python'))
from health_wire import read, write

class Failure(Exception):
    def __init__(self, code, native_status=None, cleanup=None):
        self.code, self.native_status, self.cleanup = code, native_status, cleanup

def integer(v, lo=0, hi=2147483647):
    if type(v) is not int or not lo <= v <= hi: raise Failure('input')
    return v

# An independent native binding table. Input/output types follow the inspected
# headers;the core decoder owns documented return semantics and output validation.
SCALARS = {
    'dhdGetPosition':'px py pz',
    'dhdGetForce':'fx fy fz',
    'dhdGetForceAndTorque':'fx fy fz tx ty tz',
    'dhdGetForceAndTorqueAndGripperForce':'fx fy fz tx ty tz f',
    'dhdGetOrientationRad':'oa ob og', 'dhdGetOrientationDeg':'oa ob og',
    'dhdGetPositionAndOrientationRad':'px py pz oa ob og',
    'dhdGetPositionAndOrientationDeg':'px py pz oa ob og',
    'dhdGetGripperAngleRad':'a', 'dhdGetGripperAngleDeg':'a',
    'dhdGetGripperGap':'g', 'dhdGetLinearVelocity':'vx vy vz',
    'dhdGetAngularVelocityRad':'wx wy wz', 'dhdGetAngularVelocityDeg':'wx wy wz',
    'dhdGetGripperLinearVelocity':'vg', 'dhdGetGripperAngularVelocityRad':'wg',
    'dhdGetGripperAngularVelocityDeg':'wg',
}
MATRICES = {'dhdGetOrientationFrame':[], 'dhdGetPositionAndOrientationFrame':['px','py','pz']}
READS = set(SCALARS) | set(MATRICES) | {'dhdGetStatus','dhdGetSerialNumber'}
CAPS = {'base':'dhdHasBase','wrist':'dhdHasWrist','activeWrist':'dhdHasActiveWrist','gripper':'dhdHasGripper','activeGripper':'dhdHasActiveGripper','leftHanded':'dhdIsLeftHanded'}

def binding(lib, name, result, args):
    try: fn = getattr(lib, name)
    except AttributeError: raise Failure('backend-version')
    fn.restype, fn.argtypes = result, args
    return fn

def load(path):
    if sys.platform not in ('win32','linux','darwin') or C.sizeof(C.c_void_p) != 8: raise Failure('backend-version')
    if not isinstance(path,str) or not os.path.isabs(path) or not os.path.isfile(path): raise Failure('backend-missing')
    directory = os.add_dll_directory(str(Path(path).parent)) if sys.platform == 'win32' else None
    try: return (C.WinDLL(path) if sys.platform == 'win32' else C.CDLL(path)), directory
    except Exception:
        if directory: directory.close()
        raise Failure('backend-missing')

def bytestring(value):
    if not isinstance(value,bytes) or not 1 <= len(value) <= 4096: raise Failure('metadata')
    return value

class Session:
    def __init__(self, options, library=None):
        self.api, self.handle, self.directory, self.closed = {}, None, None, False
        self.unaddressable_open=False
        if not isinstance(options,dict) or set(options) != {'libraryPath','selection','mode','operations','leaseMs','closeTimeoutMs'}: raise Failure('input')
        if options['mode'] != 'brake-monitor': raise Failure('input')
        self.options=options
        selection=options['selection']
        if not isinstance(selection,dict) or set(selection)-{'index','serialNumber','systemType'} or not {'index','serialNumber'} <= set(selection): raise Failure('input')
        index=integer(selection['index'],0,127)
        serial=integer(selection['serialNumber'],0,65535)
        if 'systemType' in selection: integer(selection['systemType'])
        self.operations=options['operations']
        if not isinstance(self.operations,list) or not 1 <= len(self.operations) <= 21 or any(type(op) is not str or op not in READS for op in self.operations) or len(set(self.operations)) != len(self.operations): raise Failure('input')
        integer(options['leaseMs'],1000,300000)
        integer(options['closeTimeoutMs'],1,30000)
        try:
            if (C.sizeof(C.c_void_p),C.sizeof(C.c_int),C.sizeof(C.c_ushort),C.sizeof(C.c_double),C.sizeof(C.c_bool)) != (8,4,2,8,1): raise Failure('backend-version')
            if library is None: library,self.directory=load(options['libraryPath'])
            self.library=library
            self.bind('dhdGetSDKVersion',None,[C.POINTER(C.c_int)]*4)
            version=[C.c_int() for _ in range(4)]
            self.api['dhdGetSDKVersion'](*[C.byref(v) for v in version])
            version=[v.value for v in version]
            if version[:3] != [3,17,7] or version[3] < 0: raise Failure('backend-version')
            signatures={
                'dhdGetSDKVersionStr':(C.c_char_p,[]),
                'dhdErrorGetLast':(C.c_int,[]),'dhdErrorGetStr':(C.c_char_p,[C.c_int]),
                'dhdGetDeviceCount':(C.c_int,[]),'dhdGetAvailableCount':(C.c_int,[]),
                'dhdOpenID':(C.c_int,[C.c_byte]),'dhdClose':(C.c_int,[C.c_byte]),
                'dhdStop':(C.c_int,[C.c_byte]),'dhdGetDeviceID':(C.c_int,[]),
                'dhdGetSystemType':(C.c_int,[C.c_byte]),'dhdGetSystemName':(C.c_char_p,[C.c_byte]),
                'dhdGetStatus':(C.c_int,[C.POINTER(C.c_int),C.c_byte]),
                'dhdGetSerialNumber':(C.c_int,[C.POINTER(C.c_ushort),C.c_byte]),
            }
            for name in CAPS.values(): signatures[name]=(C.c_bool,[C.c_byte])
            for op in self.operations:
                if op in SCALARS: signatures[op]=(C.c_int,[C.POINTER(C.c_double)]*len(SCALARS[op].split())+[C.c_byte])
                if op in MATRICES: signatures[op]=(C.c_int,[C.POINTER(C.c_double)]*len(MATRICES[op])+[C.POINTER(C.c_double*3),C.c_byte])
            for name,(result,args) in signatures.items(): self.bind(name,result,args)
            sdk_name=bytestring(self.api['dhdGetSDKVersionStr']())
            count=self.api['dhdGetDeviceCount']()
            if count < 0: raise Failure('device',self.error()['code'])
            available=self.api['dhdGetAvailableCount']()
            if available < 0: raise Failure('device',self.error()['code'])
            if not 1 <= count <= 128 or not 1 <= available <= count or index >= count: raise Failure('ownership')
            # An entirely fresh private library process must have no opened handle.
            # Never accept/close a handle borrowed from another caller in this process.
            if self.api['dhdGetDeviceID']() != -1: raise Failure('ownership')
            opened=self.api['dhdOpenID'](index)
            if opened < 0: raise Failure('device',self.error()['code'])
            if not 0 <= opened <= 127:
                self.unaddressable_open=True
                raise Failure('backend-version')
            self.handle=opened
            native_serial=C.c_ushort()
            self.ok('dhdGetSerialNumber',C.byref(native_serial),opened)
            system_type=self.api['dhdGetSystemType'](opened)
            if system_type < 0: raise Failure('device',self.error()['code'])
            if native_serial.value != serial or ('systemType' in selection and selection['systemType'] != system_type): raise Failure('ownership')
            # No force/motion/reset/calibration calls. BRAKE mode is an explicit startup policy.
            self.ok('dhdStop',opened)
            status=(C.c_int*17)()
            self.ok('dhdGetStatus',status,opened)
            if status[5] != 0 or status[6] != 1: raise Failure('device')
            self.meta={'sdkVersion':version,'sdkVersionString':sdk_name,'deviceId':opened,'deviceCount':count,'availableCount':available,'serialNumber':native_serial.value,'systemType':system_type,'systemName':bytestring(self.api['dhdGetSystemName'](opened)),'capabilities':{key:bool(self.api[name](opened)) for key,name in CAPS.items()},'status':list(status),'startupStopResult':0,'operations':self.operations,'mode':'brake-monitor'}
        except Exception as error:
            report=self.close()
            if isinstance(error,Failure): error.cleanup=report;raise
            raise Failure('backend',cleanup=report) from error

    def bind(self,name,result,args):
        self.api[name]=binding(self.library,name,result,args)

    def error(self):
        # Capture enum before any subsequent SDK call on the same native thread.
        code=self.api['dhdErrorGetLast']()
        message=self.api['dhdErrorGetStr'](code)
        return {'code':code,'message':bytestring(message) if message else b''}

    def ok(self,name,*args):
        result=self.api[name](*args)
        if result != 0: raise Failure('device',self.error()['code'])
        return result

    def read(self,operations):
        if not isinstance(operations,list) or not 1 <= len(operations) <= 21 or any(type(op) is not str or op not in self.operations for op in operations) or len(set(operations)) != len(operations): raise Failure('input')
        receipts=[]
        for op in operations:
            fields={}
            if op in SCALARS:
                fields={k:C.c_double() for k in SCALARS[op].split()}
                args=[C.byref(v) for v in fields.values()]
            elif op in MATRICES:
                fields={k:C.c_double() for k in MATRICES[op]}
                matrix=((C.c_double*3)*3)()
                args=[C.byref(v) for v in fields.values()]+[matrix]
            else:
                fields={'status':(C.c_int*17)()} if op=='dhdGetStatus' else {'sn':C.c_ushort()}
                args=[fields['status']] if op=='dhdGetStatus' else [C.byref(fields['sn'])]
            result=self.api[op](*args,self.handle)
            receipt={'deviceId':self.handle,'result':result}
            if result == -1: receipt['error']=self.error()
            # Unsuccessful pointer memory is not transmitted,even if the SDK wrote it.
            # The core determines per-operation TIMEGUARD vs unrecognized status1.
            if result in (0,1):
                receipt['outputs']={k:(list(v) if isinstance(v,C.Array) else v.value) for k,v in fields.items()}
                if op in MATRICES: receipt['outputs']['matrix']=[list(row) for row in matrix]
            receipts.append(receipt)
        return receipts

    def close(self):
        if self.closed: return self.report
        self.closed=True
        report={'forced':False}
        if self.handle is not None:
            for name,field in [('dhdStop','stop'),('dhdClose','close')]:
                try:
                    result=self.api[name](self.handle)
                    report[field+'Result']=result
                    if result != 0:
                        report['forced']=True
                        report[field+'Error']=self.error()
                except Exception: report['forced']=True
            self.handle=None
        else: report.update({'noHandleOpened':not self.unaddressable_open,'forced':self.unaddressable_open})
        if self.directory:
            self.directory.close();self.directory=None
        self.report=report
        return report

def main(session_factory=Session):
    # Native SDK diagnostic printf output must not corrupt the canonical IPC pipe.
    wire=os.fdopen(os.dup(sys.stdout.fileno()),'wb',buffering=0)
    os.dup2(sys.stderr.fileno(),sys.stdout.fileno())
    # A daemon waiting on sys.stdin.buffer retains its buffered-reader lock and
    # can stall interpreter finalization after the idle lease. Private unbuffered
    # FileIO avoids that global lock;canonical read() handles short reads itself.
    pipe=os.fdopen(os.dup(sys.stdin.fileno()),'rb',buffering=0)
    session=None
    done=threading.Event()
    armed=threading.Event()
    def arm_exit(grace):
        if armed.is_set(): return
        armed.set()
        # No SDK calls from this watchdog. If its main native call cannot return,
        # process termination stays distinct from any native stop acknowledgement.
        def watchdog():
            if not done.wait(grace/1000): os._exit(1)
        threading.Thread(target=watchdog,daemon=True).start()
    try:
        first=read(pipe,65536)
        if not isinstance(first,dict) or first.get('method') != 'init': raise Failure('input')
        integer(first.get('id'),1)
        options=first.get('args')
        if not isinstance(options,dict): raise Failure('input')
        grace=integer(options.get('closeTimeoutMs'),1,30000)
        commands=queue.Queue(maxsize=1)
        def reader():
            try:
                while True:
                    value=read(pipe,65536);commands.put(value)
                    if value is None or value.get('method')=='close':
                        arm_exit(grace);return
            except Exception:
                arm_exit(grace);commands.put(None)
        threading.Thread(target=reader,daemon=True).start()
        session=session_factory(options)
        write(wire,{'id':first['id'],'value':session.meta})
        while True:
            try: request=commands.get(timeout=options['leaseMs']/1000)
            except queue.Empty:
                arm_exit(grace);raise Failure('deadline')
            if request is None: raise Failure('closed')
            if not isinstance(request,dict): raise Failure('input')
            integer(request.get('id'),1)
            if request.get('method')=='close':
                write(wire,{'id':request['id'],'value':session.close()});session=None;break
            args=request.get('args')
            if request.get('method')!='read' or not isinstance(args,dict) or set(args)!={'operations'}: raise Failure('input')
            write(wire,{'id':request['id'],'value':session.read(args['operations'])})
    except Exception as error:
        cleanup=getattr(error,'cleanup',None)
        if session:
            try: cleanup=session.close()
            except Exception: pass
            session=None
        try: write(wire,{'type':'failed',**({'cleanup':cleanup} if cleanup is not None else {}),'error':{'code':error.code if isinstance(error,Failure) else 'backend',**({'nativeStatus':error.native_status} if isinstance(error,Failure) and error.native_status is not None else {})}})
        except Exception: pass
    finally:
        if session:
            try: session.close()
            except Exception: pass
        wire.close()
        done.set()

if __name__=='__main__': main()
