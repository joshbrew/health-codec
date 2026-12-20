"""Existing canonical health-wire process boundary. Explicit native operations only."""
import os
from pathlib import Path
import queue
import sys
import threading
sys.path.insert(0,str(Path(__file__).resolve().parent))
from abi import Failure,integer
from runtime import Session
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'transports'/'process'/'python'))
from health_wire import read,write


def main(factory=Session):
    pipe,wire,session=os.fdopen(os.dup(0),'rb',buffering=0),os.fdopen(os.dup(1),'wb',buffering=0),None
    # Reserve the protocol descriptor before any native loader/init. Ordinary
    # Python/C stdout diagnostics go to stderr,not into framed health-wire data.
    os.dup2(2,1);sys.stdout=sys.stderr
    forced=False
    try:
        first=read(pipe,8388608)
        if not first or first.get('method')not in ('init','discover','inspect','inspectDevice'):raise Failure('input')
        options=first.get('args',{});options['operation']=first['method']
        session=factory(options)
        write(wire,{'id':first['id'],'value':session.result});wire.flush()
        commands=queue.Queue(maxsize=1)
        def wake_fault():
            try:commands.put_nowait({'method':'fault'})
            except queue.Full:pass
        session.wake_fault=wake_fault
        if session.fatal:wake_fault()
        def reader():
            try:
                while True:
                    request=read(pipe,8388608);commands.put(request)
                    if request is None or request.get('method')=='close':return
            except Exception:commands.put(None)
        threading.Thread(target=reader,daemon=True).start()
        while True:
            try:request=commands.get(timeout=integer(options['leaseMs'],1000,60000)/1000)
            except queue.Empty:break
            if request is None:break
            if request.get('method')=='fault':raise Failure(session.fatal or'device')
            integer(request['id'],1,9007199254740991)
            if request['method']=='close':
                result=session.close();forced=result['forced'];write(wire,{'id':request['id'],'value':result});wire.flush();session=None;break
            if first['method']!='init':raise Failure('input')
            args=request.get('args',{})
            if not isinstance(args,dict):raise Failure('input')
            allowed={'read':set(),'getCoreConfig':set(),'getStatus':set(),'getBattery':set(),
                     'getAnnotations':{'offset','limit'},'readLog':{'offset','maxBytes'},
                     'getChargingSettings':set(),'annotate':{'text'},'clearAnnotations':set(),
                     'setChargingSettings':{'enabledOnWhileCharging','sleepTimeoutMinutes'},'pause':set(),'resume':set()}
            if request['method']not in allowed or not set(args)<=allowed[request['method']]:raise Failure('input')
            value=session.command(request['method'],args)
            write(wire,{'id':request['id'],'value':value});wire.flush()
    except Exception as error:
        forced=forced or getattr(error,'cleanup_report',{}).get('forced',False)
        try:
            write(wire,{'type':'failed','error':{'code':error.code if isinstance(error,Failure)else'device',
                  **({'nativeStatus':error.native_status}if isinstance(error,Failure)and error.native_status is not None else{})}});wire.flush()
        except Exception:pass
    finally:
        if session:
            try:forced=session.close()['forced']
            except Exception:forced=True
    # Never destruct/free managers while an uncertain native transition or callback
    # may still own them. The OS tears down this owned process;parent observes exit.
    if forced:os._exit(0)


if __name__=='__main__':main()
