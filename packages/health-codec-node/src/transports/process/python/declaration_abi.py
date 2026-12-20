"""Stdlib loader for explicit,reviewed C declaration tables. No vendor imports."""
import ctypes as C
import hashlib,os,sys
from pathlib import Path
PRIMITIVES={'u16':C.c_uint16,'u32':C.c_uint32,'i16':C.c_int16,'i32':C.c_int32,'i8':C.c_int8,'u8':C.c_uint8,'char':C.c_char,'f32':C.c_float,'f64':C.c_double,'handle':C.c_void_p}
class Failure(Exception):
    def __init__(self,code,status=None):self.code,self.native_status=code,status
def integer(value,low,high):
    if type(value)is not int or not low<=value<=high:raise Failure('input')
    return value
class Declarations:
    def __init__(self,schema):
        self.schema=schema;self.structures={}
        for name,desc in schema['structures'].items():self.structures[name]=type(name,(C.Structure,),{'_pack_':desc['pack'],'_fields_':[(field,self.ctype(kind))for field,kind in desc['fields']]})
    def ctype(self,value):
        if isinstance(value,list):return self.ctype(value[0])*value[1]
        if value.startswith('*'):return C.POINTER(self.ctype(value[1:]))
        return PRIMITIVES[value]if value in PRIMITIVES else self.structures[value]
    def snapshot(self,value,name):
        cls=self.structures[name];out={}
        for field,kind in self.schema['structures'][name]['fields']:
            if isinstance(kind,list):out[field]=C.string_at(C.addressof(value)+getattr(cls,field).offset,C.sizeof(self.ctype(kind)))
            elif kind in self.structures:out[field]=self.snapshot(getattr(value,field),kind)
            elif kind in ('f32','f64'):out[field]=float(getattr(value,field))
            else:out[field]=int(getattr(value,field))
        return out
    def construct(self,value,name):
        fields=self.schema['structures'][name]['fields']
        if type(value)is not dict or set(value)!={f for f,_ in fields}:raise Failure('input')
        out=self.structures[name]()
        for field,kind in fields:
            v=value[field]
            if isinstance(kind,list):
                size=C.sizeof(self.ctype(kind))
                if type(v)is not bytes or len(v)!=size:raise Failure('input')
                C.memmove(C.addressof(out)+getattr(type(out),field).offset,v,size)
            elif kind in self.structures:setattr(out,field,self.construct(v,kind))
            elif kind in ('f32','f64'):
                if type(v)not in (int,float):raise Failure('input')
                setattr(out,field,v)
            else:
                t=self.ctype(kind);bits=C.sizeof(t)*8;signed=kind.startswith('i');integer(v,-(1<<(bits-1))if signed else 0,(1<<(bits-1 if signed else bits))-1);setattr(out,field,v)
        return out
class DeclarationABI:
    def __init__(self,path,expected_hash,declarations,library=None):
        if sys.version_info<(3,11)or sys.platform not in ('win32','linux')or C.sizeof(C.c_void_p)!=8 or sys.byteorder!='little':raise Failure('backend-version')
        self.directory=None;self.sha256=expected_hash;self.declarations=declarations
        if library is None:
            p=Path(path)
            if not p.is_absolute()or not p.is_file():raise Failure('backend-missing')
            with p.open('rb')as f:digest=hashlib.file_digest(f,'sha256').hexdigest()
            if digest!=expected_hash:raise Failure('ownership')
            try:
                if sys.platform=='win32':self.directory=os.add_dll_directory(str(p.parent))
                library=C.CDLL(str(p))
            except Exception:raise Failure('backend-missing')
        self.lib=library;self.bound={}
        self.bind(declarations.schema['functions'])
    def bind(self,functions):
        try:
            for name,spec in functions.items():
                fn=getattr(self.lib,name);fn.argtypes=[self.declarations.ctype(t)for t in spec['arguments']];fn.restype=self.declarations.ctype(spec['returns']);self.bound[name]=spec
        except Exception:raise Failure('backend-version')
    def checked(self,name,*args):
        status=int(getattr(self.lib,name)(*args))&0xffffffff
        if status:raise Failure('device',status)
        return status
    def info(self):
        return {'profile':self.declarations.schema['profile'],'librarySha256':self.sha256,'pointerBits':64,'byteOrder':'little','platform':sys.platform,
                'libraryVersion':None,'vendorPythonImported':False,'symbols':list(self.bound),
                'structSizes':{name:C.sizeof(cls)for name,cls in self.declarations.structures.items()}}
