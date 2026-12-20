"""Original stdlib declarations for pinned Cast13.1.0 headers; no vendor Python code.
Default native alignment/cdecl on 64-bit little-endian Windows/Linux/macOS.
"""
import ctypes as C
import hashlib,os,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'transports'/'process'/'python'))
from declaration_abi import Failure,integer
from health_wire import BigInt

I=C.c_int; D=C.c_double; LL=C.c_longlong; P=C.c_void_p
class CusTgcInfo(C.Structure):_fields_=[('depth',D),('gain',D)]
class CusPosInfo(C.Structure):_fields_=[('tm',LL)]+[(k,D)for k in ('gx','gy','gz','ax','ay','az','mx','my','mz','qw','qx','qy','qz')]
class CusProbeInfo(C.Structure):_fields_=[(k,I)for k in ('version','elements','pitch','radius','frequency')]
class CusProcessedImageInfo(C.Structure):_fields_=[('width',I),('height',I),('bitsPerPixel',I),('imageSize',I),('micronsPerPixel',D),('originX',D),('originY',D),('tm',LL),('angle',D),('fps',D),('overlay',I),('format',I),('tgc',CusTgcInfo*10)]
class CusRawImageInfo(C.Structure):_fields_=[('lines',I),('samples',I),('bitsPerSample',I),('axialSize',D),('lateralSize',D),('samplingRate',D),('vsound',D),('tm',LL),('jpeg',I),('rf',I),('angle',D),('fps',D),('tgc',CusTgcInfo*10)]
class CusSpectralImageInfo(C.Structure):_fields_=[('lines',I),('samples',I),('bitsPerSample',I),('period',D),('micronsPerSample',D),('velocityPerSample',D),('pw',I)]
Processed=C.CFUNCTYPE(None,P,C.POINTER(CusProcessedImageInfo),I,C.POINTER(CusPosInfo))
Raw=C.CFUNCTYPE(None,P,C.POINTER(CusRawImageInfo),I,C.POINTER(CusPosInfo))
Spectral=C.CFUNCTYPE(None,P,C.POINTER(CusSpectralImageInfo))
Ready=C.CFUNCTYPE(None,I,LL,I);Imu=C.CFUNCTYPE(None,C.POINTER(CusPosInfo))
Freeze=C.CFUNCTYPE(None,I);Button=C.CFUNCTYPE(None,I,I);Progress=C.CFUNCTYPE(None,I);Error=C.CFUNCTYPE(None,P)
Connect=C.CFUNCTYPE(None,I,I,I);Return=C.CFUNCTYPE(None,I)
class Args(C.Structure):_fields_=[('argc',I),('argv',C.POINTER(C.c_char_p))]
class CusInitParams(C.Structure):_fields_=[('args',Args),('storeDir',C.c_char_p),('newProcessedImageFn',Processed),('newRawImageFn',Raw),('newSpectralImageFn',Spectral),('newImageReadyFn',Ready),('newImuDataFn',Imu),('freezeFn',Freeze),('buttonFn',Button),('progressFn',Progress),('errorFn',Error),('width',I),('height',I)]
STRUCTURES={s.__name__:s for s in (CusTgcInfo,CusPosInfo,CusProbeInfo,CusProcessedImageInfo,CusRawImageInfo,CusSpectralImageInfo,Args,CusInitParams)}
def snapshot(v):
    out={}
    for k,t in type(v)._fields_:
        value=getattr(v,k)
        if issubclass(t,C.Array):out[k]=[snapshot(x)for x in value]
        elif k=='tm':out[k]=BigInt(value)
        else:out[k]=value
    return out
class ABI:
    def __init__(self,path,expected_hash,library=None):
        if sys.version_info<(3,11)or sys.platform not in ('win32','linux','darwin')or C.sizeof(P)!=8 or C.sizeof(I)!=4 or C.sizeof(LL)!=8 or sys.byteorder!='little':raise Failure('backend-version')
        self.directory=None;self.sha256=expected_hash
        if library is None:
            p=Path(path)
            if not p.is_absolute()or not p.is_file():raise Failure('backend-missing')
            with p.open('rb')as f:digest=hashlib.file_digest(f,'sha256').hexdigest()
            if digest!=expected_hash:raise Failure('ownership')
            try:
                if sys.platform=='win32':self.directory=os.add_dll_directory(str(p.parent))
                library=C.CDLL(str(p))
            except Exception:raise Failure('backend-missing')
        self.lib=library
        self.functions={'castDefaultInitParams':([],CusInitParams),'castInit':([C.POINTER(CusInitParams)],I),'castDestroy':([],I),'castConnect':([C.c_char_p,C.c_uint,C.c_char_p,Connect],I),'castDisconnect':([Return],I),'castIsConnected':([],I),'castProbeInfo':([C.POINTER(CusProbeInfo)],I)}
        try:
            for name,(args,ret)in self.functions.items():fn=getattr(self.lib,name);fn.argtypes=args;fn.restype=ret
        except Exception:raise Failure('backend-version')
    def checked(self,name,*args):
        status=int(getattr(self.lib,name)(*args))
        if status!=0:raise Failure('device',status)
        return status
    def info(self):
        return {'headerVersion':'13.1.0','librarySha256':self.sha256,'runtimeVersion':None,'platform':sys.platform,'pointerBits':64,'byteOrder':'little','vendorPythonImported':False,'symbols':list(self.functions),'structures':{name:{'size':C.sizeof(cls),'alignment':C.alignment(cls),'offsets':{k:getattr(cls,k).offset for k,_ in cls._fields_}}for name,cls in STRUCTURES.items()}}
