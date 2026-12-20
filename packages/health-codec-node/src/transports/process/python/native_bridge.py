"""Explicit native operations over the one canonical health-wire process format."""
import os,queue,sys,threading
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from declaration_abi import Failure,integer
from health_wire import read,write

def serve_native(factory,allowed,argument_methods=(),pairing=False,maximum=8388608):
    integer(maximum,1024,67108864)
    pipe,wire=os.fdopen(os.dup(0),'rb',buffering=0),os.fdopen(os.dup(1),'wb',buffering=0)
    os.dup2(2,1);sys.stdout=sys.stderr
    session=None
    try:
        first=read(pipe,maximum)
        initial=('inspect','discover','inspectDevice','init','manage')+(('pair',)if pairing else())
        if not isinstance(first,dict)or first.get('method')not in initial:raise Failure('input')
        options=first.get('args',{});options['operation']=first['method'];session=factory(options)
        write(wire,{'id':first['id'],'value':session.result},maximum);wire.flush()
        requests=queue.Queue(maxsize=1)
        native_fault=object()
        def notify_native_fault():
            try:requests.put_nowait(native_fault)
            except queue.Full:pass # An already queued command will observe the fault.
        if callable(getattr(session,'set_failure_notifier',None)):session.set_failure_notifier(notify_native_fault)
        def reader():
            try:
                while True:
                    request=read(pipe,maximum);requests.put(request)
                    if request is None or request.get('method')=='close':return
            except Exception:requests.put(None)
        threading.Thread(target=reader,daemon=True).start()
        while True:
            try:request=requests.get(timeout=integer(options['leaseMs'],1000,60000)/1000)
            except queue.Empty:break
            if request is None:break
            if request is native_fault:
                session.raise_failure()
                raise Failure('device')
            integer(request['id'],1,9007199254740991)
            if request['method']=='close':
                value=session.close();write(wire,{'id':request['id'],'value':value},maximum);wire.flush();session=None;break
            method=request['method'];args=request.get('args',{})
            if first['method']not in ('init','manage')or method not in allowed:raise Failure('input')
            if method in argument_methods and args!={}:
                if first['method']!='manage' or type(args)is not dict:raise Failure('input')
                value=session.command(method,args)
            else:
                if args!={}:raise Failure('input')
                value=session.command(method)
            write(wire,{'id':request['id'],'value':value},maximum);wire.flush()
    except Exception as error:
        cleanup=None
        if session:
            try:cleanup=session.close();session=None
            except Exception:pass
        elif hasattr(error,'cleanup_report'):cleanup=error.cleanup_report
        try:write(wire,{'type':'failed','error':{'code':error.code if isinstance(error,Failure)else'device',**({'nativeStatus':error.native_status}if isinstance(error,Failure)and error.native_status is not None else{})},**({'cleanup':cleanup}if cleanup is not None else{})},maximum);wire.flush()
        except Exception:pass
    finally:
        if session:
            try:session.close()
            except Exception:pass
    # The owned process owns all SDK loader/worker lifetime;never manually unload
    # a library that may still have internal threads after an uncertain close.


