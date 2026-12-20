"""Explicit version/export probe; no headset,port,SDK package or acquisition thread."""
import ctypes as C
import json,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[3]/'transports'/'process'/'python'))
from declaration_abi import Declarations,DeclarationABI,Failure,integer
from health_wire import Typed
SCHEMA=json.loads((Path(__file__).parent/'abi.json').read_text(encoding='utf-8'))
DECLARATIONS=Declarations(SCHEMA)

def cbytes(pointer,limit):
    if not pointer:return None
    # Preserve bytes and cap work before constructing a Python string. A damaged
    # vendor pointer can still fault; it never runs in the application process.
    out=bytearray()
    for i in range(limit+1):
        value=C.c_ubyte.from_address(pointer+i).value
        if value==0:return bytes(out)
        if i==limit:raise Failure('capacity')
        out.append(value)
    raise Failure('capacity')

class Session:
    def __init__(self,options,library=None):
        if type(options)is not dict or set(options)!={'operation','libraryPath','librarySha256','expectedApiVersion','leaseMs'}or options['operation']!='inspect':raise Failure('input')
        integer(options['leaseMs'],1000,60000)
        expected=options['expectedApiVersion']
        if type(expected)is not str or not 1<=len(expected)<=256 or any(ord(c)<32 or ord(c)>126 for c in expected):raise Failure('input')
        digest=options['librarySha256']
        if type(digest)is not str or len(digest)!=64 or any(c not in '0123456789abcdef'for c in digest):raise Failure('input')
        api=DeclarationABI(options['libraryPath'],digest,DECLARATIONS,library)
        self.api=api
        if cbytes(api.lib.DSI_Error(),4096):raise Failure('device')
        raw=cbytes(api.lib.DSI_GetAPIVersion(),256)
        if cbytes(api.lib.DSI_Error(),4096):raise Failure('device')
        if raw!=expected.encode('ascii'):raise Failure('backend-version')
        available=[];missing=[]
        for name in SCHEMA['declaredExports']:
            try:getattr(api.lib,name);available.append(name)
            except AttributeError:missing.append(name)
        self.result={'profile':SCHEMA['profile'],'declarationHeaderVersion':SCHEMA['headerVersion'],
          'apiVersion':expected,'apiVersionBytes':Typed('u8',raw),'librarySha256':digest,
          'platform':sys.platform,'pointerBits':C.sizeof(C.c_void_p)*8,'byteOrder':sys.byteorder,
          'cIntBits':C.sizeof(C.c_int)*8,'cSizeTBits':C.sizeof(C.c_size_t)*8,'cLongBits':C.sizeof(C.c_long)*8,
          'probeExports':list(SCHEMA['functions']),'availableExports':available,'missingExports':missing,
          'deviceOpened':False,'vendorPythonImported':False,'installedBinaryAbiAccepted':False}
    def close(self):return {'deviceOpened':False}

if __name__=='__main__':
    from native_bridge import serve_native
    serve_native(Session,[])
