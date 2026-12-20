"""Independent stdlib pack4 reference. Original public data is development-only.
No original reader/vendor code is imported or executed;no unit transforms.
"""
import ctypes as C,json,hashlib,math,sys
from pathlib import Path
class Main(C.LittleEndianStructure):
    _pack_=4
    _fields_=[('size_header',C.c_int32),('num_of_plats',C.c_int32),('num_of_instrs',C.c_int32),('name',C.c_char*100),('test_date',C.c_char*12),('sub_dob',C.c_char*12),('weight',C.c_double),('height',C.c_double),('sex',C.c_char*4),('trl_num',C.c_int32),('trl_lth',C.c_double)]+[(n,C.c_int32) for n in ['zmth','wtmth','delayks','trigmth','trigchan','pre_trig','post_trig']]+[('trigval',C.c_double),('_reserved1',C.c_ubyte*4),('rate',C.c_int32),('protocol',C.c_char*150),('test_type',C.c_char*200),('cmnfl',C.c_char*150),('trldscfl',C.c_char*150),('test_by',C.c_char*100),('_reserved2',C.c_ubyte*2),('units',C.c_int32)]
class Instrument(C.LittleEndianStructure):
    _pack_=4
    _fields_=[('size_header',C.c_int32),('ser_num',C.c_int32),('layout_num',C.c_int32),('model',C.c_char*20)]+[(n,C.c_int32) for n in ['num_chans','tr_strt_chan','tr_end_chan','data_strt_chan','data_end_chan']]+[('length',C.c_float),('width',C.c_float),('offset',C.c_float*3),('sens',C.c_float*32),('chans',C.c_int32*32),('coord',C.c_float*16),('interdist',C.c_float*3),('ampgain',C.c_float*32),('extvoltage',C.c_float*32),('acqrange',C.c_float*32)]+[(n,C.c_float) for n in ['zero_period','latency_period','trigger_time','end_time','post_trig_time']]+[('zero',C.c_int32*32),('rate',C.c_int32),('trig_val',C.c_float),('end_val',C.c_float)]
assert C.sizeof(Main)==968 and C.sizeof(Instrument)==948
def scalar(n):
    if isinstance(n,float):
        if math.isnan(n):return 'NaN'
        if math.isinf(n):return 'Infinity' if n>0 else '-Infinity'
        if n==0 and math.copysign(1,n)<0:return '-0'
    return n
def record(obj):
    out={}
    for name,_ in obj._fields_:
        if name.startswith('_'):continue
        v=getattr(obj,name)
        out[name]=v.decode('latin1') if isinstance(v,bytes) else [scalar(n) for n in v] if isinstance(v,C.Array) else scalar(v)
    return out
b=Path(sys.argv[1]).read_bytes()
blob=hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
assert blob=='65fe3d2069da127ec04e3d5b70466f68beec37d2'
assert int.from_bytes(b[:4],'little',signed=True)==105
m=Main.from_buffer_copy(b,4);count=m.num_of_plats+m.num_of_instrs
inst=[Instrument.from_buffer_copy(b,972+j*948) for j in range(count)]
at=972+count*948;rows=int(m.trl_lth*m.rate);channels=sum(i.num_chans for i in inst)
assert len(b)==at+rows*channels*8
samples=(C.c_double*(rows*channels)).from_buffer_copy(b,at)
proof={'gitBlob':blob,'sha256':hashlib.sha256(b).hexdigest(),'headerSha256':hashlib.sha256(b[:at]).hexdigest(),'dataSha256':hashlib.sha256(b[at:]).hexdigest(),'headerBytes':at,'rows':rows,'channels':channels,'cells':len(samples),'main':record(m),'instruments':[record(i) for i in inst],'values':[scalar(n) for n in samples]}
Path(sys.argv[2]).write_text(json.dumps(proof,ensure_ascii=True,allow_nan=False)+'\n',encoding='utf8')
print(json.dumps({'rows':rows,'channels':channels,'cells':len(samples),'independentStdlib':True,'transformations':0}))
