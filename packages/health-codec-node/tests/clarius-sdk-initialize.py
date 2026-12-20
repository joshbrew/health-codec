"""Explicit developer SDK smoke check:initialize/destroy only, never connect to an endpoint."""
import ctypes as C,json,os,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'src/integrations/clarius'))
from cast_abi import ABI
wire=os.fdopen(os.dup(1),'w',encoding='utf-8');os.dup2(2,1);sys.stdout=sys.stderr
a=ABI(sys.argv[1],sys.argv[2]);params=a.lib.castDefaultInitParams();roots=[]
for name,ctype in type(params)._fields_:
    if name.endswith('Fn'):
        callback=ctype(lambda *args:None);roots.append(callback);setattr(params,name,callback)
store=sys.argv[3].encode('utf-8');params.storeDir=store;params.width=320;params.height=240
init=None;destroy=None
try:init=int(a.lib.castInit(C.byref(params)))
finally:destroy=int(a.lib.castDestroy())
json.dump({'librarySha256':sys.argv[2],'initStatus':init,'destroyStatus':destroy,'connected':False,'probeOpened':False,'vendorPythonImported':False,'callbackRoots':len(roots)},wire);wire.flush()
