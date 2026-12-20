"""Canonical bounded process runtime shared by explicitly selected native owners."""
import os
from pathlib import Path
import queue
import sys
import threading
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'transports'/'process'/'python'))
from health_wire import read,write
class Failure(Exception):
    def __init__(self,code,native_status=None,cleanup=None,operation=None):self.code,self.native_status,self.cleanup,self.operation=code,native_status,cleanup,operation
def integer(v,lo,hi):
    if type(v) is not int or not lo<=v<=hi:raise Failure('input')
    return v
ZERO=b'<AAAAAAAAAAAAAA>'
def valid(frame):return len(frame)==16 and frame[0]==60 and frame[15]==62 and all(65<=b<=80 for b in frame[1:13]) and 65<=frame[13]<=192

def run(Session):
    wire=os.fdopen(os.dup(sys.stdout.fileno()),'wb',buffering=0);os.dup2(sys.stderr.fileno(),sys.stdout.fileno())
    pipe=os.fdopen(os.dup(sys.stdin.fileno()),'rb',buffering=0)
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
                    commands.put(request)
                    if terminal:return
            except Exception:arm(grace);commands.put(None)
        threading.Thread(target=reader,daemon=True).start()
        if o.get('backend')=='libusb-1.0':
            from libusb_owner import Session
        session=Session(o,cancel);write(wire,{'id':first['id'],'value':session.meta})
        while True:
            try:request=commands.get(timeout=o['leaseMs']/1000)
            except queue.Empty:arm(grace);raise Failure('deadline')
            if not isinstance(request,dict):raise Failure('closed')
            integer(request.get('id'),1,2147483647)
            method=request.get('method')
            if method=='close':write(wire,{'id':request['id'],'value':session.close()});session=None;break
            if request.get('args')!={}:raise Failure('input')
            if method=='read':value=session.exchange()
            elif method in session.rpc:value=session.rpc[method]()
            else:raise Failure('input')
            write(wire,{'id':request['id'],'value':value})
    except Exception as e:
        cleanup=getattr(e,'cleanup',None)
        if session:
            session.capture(e)
            try:cleanup=session.close()
            except Exception:pass
            session=None
        try:write(wire,{'type':'failed','error':{'code':e.code if isinstance(e,Failure) else 'backend',**({'nativeStatus':e.native_status} if isinstance(e,Failure) and e.native_status is not None else {})},**({'cleanup':cleanup} if cleanup is not None else {})})
        except Exception:pass
    finally:
        if session:
            try:session.close()
            except Exception:pass
        wire.close();done.set()

