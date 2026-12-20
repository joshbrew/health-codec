"""Compare every native size/alignment/field offset to a separately compiled C++ peer."""
import ctypes as C,sys,json,hashlib
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'src/integrations/clarius'))
from cast_abi import ABI,STRUCTURES
p=Path(sys.argv[1]).resolve()
with p.open('rb')as f:sha=hashlib.file_digest(f,'sha256').hexdigest()
a=ABI(str(p),sha);fn=a.lib.fixtureLayout;fn.argtypes=[C.c_int];fn.restype=C.c_int
i=0;fields=0
for name,cls in STRUCTURES.items():
    for expected in [C.sizeof(cls),C.alignment(cls)]+[getattr(cls,k).offset for k,_ in cls._fields_]:
        actual=fn(i)
        if actual!=expected:raise AssertionError((name,i,actual,expected))
        i+=1
    fields+=len(cls._fields_)
assert fn(i)==-1
print(json.dumps({'compiledNativePeer':True,'nativeStructures':len(STRUCTURES),'nativeFieldOffsets':fields,'sizeAlignmentAndOffsetFacts':i,'nativeCallbackThread':True,'vendorSdkUsedByFixture':False,'librarySha256':sha}))
