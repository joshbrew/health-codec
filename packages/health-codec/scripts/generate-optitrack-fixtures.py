"""Original independent little-endian NatNet4.2 vectors;no SDK/recording dependency."""
import struct,json,base64,random
from pathlib import Path
root=Path(__file__).resolve().parents[1];rng=random.Random(20261027)
def i(n):return struct.pack('<i',n)
def s(v):return v.encode('utf8')+b'\0'
def f(v):return struct.pack('<f',v)
def fs(v):return struct.pack('<'+'f'*len(v),*v)
def v3():return [rng.randint(-1000,1000)/16 for _ in range(3)]
def q4():return [0.125,-0.25,0.5,0.75]
def wrap(mid,data):return struct.pack('<HH',mid,len(data))+data
def block(records):return i(len(records))+i(sum(map(len,records)))+b''.join(records)
def rigid(id=7):return i(id)+fs([1.25,-2.5,3.75]+q4())+f(0.000125)+struct.pack('<h',-32767)
def marker(id=0x7fff0001):return i(id)+fs([4.5,5.5,6.5,0.0075])+struct.pack('<h',-32765)+f(0.0005)
def analog(id=3,arrays=None):
    arrays=arrays if arrays is not None else [[1.5,2.5,3.5],[4.5]]
    return i(id)+i(len(arrays))+b''.join(i(len(a))+fs(a) for a in arrays)
def suffix(flags=3):return struct.pack('<IIdQQQIIhi',0xfedcba98,0xffffffff,12.125,0xffffffffffffffff,0x8000000000000001,0x123456789abcdef0,0xffffffff,0x80000001,flags,0)
def frame(full=True,flags=3,number=-2147483648):
    sets=[s('Set🙂')+i(2)+fs([1,2,3,4,5,6])] if full else []
    other=[fs([7,8,9])] if full else []
    bodies=[rigid()] if full else []
    skeletons=[i(8)+i(1)+rigid(0x00080001)] if full else []
    assets=[i(9)+i(1)+rigid(10)+i(1)+marker(11)] if full else []
    labeled=[marker()] if full else []
    plates=[analog(31,[[501.25,502.5],[]])] if full else []
    devices=[analog()] if full else []
    return wrap(7,i(number)+b''.join(block(x) for x in [sets,other,bodies,skeletons,assets,labeled,plates,devices])+suffix(flags))
def rbdesc(name='Body🙂',id=7):return s(name)+i(id)+i(-1)+fs([1,2,3]+q4())+i(2)+fs([1,2,3,4,5,6])+i(0)+i(-1)+s('Marker🙂')+s('Marker2')
def desc(type,data):return i(type)+i(len(data))+data
descriptions=[
 desc(0,s('Set🙂')+i(2)+s('m1')+s('m2')),
 desc(1,rbdesc()),
 desc(2,s('Skeleton🙂')+i(8)+i(1)+rbdesc('Bone',0x00080001)),
 desc(3,i(31)+s('SYNTHETIC-PLATE')+fs([0.5,1.25,0.01,0.02,0.03])+fs([j/16 for j in range(144)])+fs([j/32 for j in range(12)])+i(2)+i(1)+i(2)+s('Fx')+s('Fy')),
 desc(4,i(3)+s('EMG🙂')+s('SYNTHETIC-DEVICE')+i(4)+i(1)+i(2)+s('Ch1')+s('Ch2')),
 desc(5,s('Camera🙂')+fs([1,2,3]+q4())),
 desc(6,s('Trained🙂')+i(1)+i(9)+i(1)+rbdesc('AssetBody',10)+i(1)+s('AssetMarker')+i(11)+fs([4,5,6,0.025])+struct.pack('<h',-32768)),
 desc(999,b'opaque\0future\xff'),
]
vectors=[]
def add(name,data,kind):vectors.append(dict(name=name,bytes=base64.b64encode(data).decode(),kind=kind))
add('full-frame',frame(),'frame');add('empty-frame',frame(False,0,0),'frame');add('version-change',frame(False,4),'bitstream-change')
add('all-models',wrap(5,i(len(descriptions))+b''.join(descriptions)),'model-definitions')
for t,d in enumerate(descriptions):add('model-'+str(t),wrap(5,i(1)+d),'model-definitions')
name=s('Motive-SYNTHETIC').ljust(256,b'\0');add('server-info',wrap(1,name+bytes([3,2,0,0,4,2,0,0])+struct.pack('<QHB4B',0xffffffffffffffff,1511,1,239,255,42,99)+b'opaque-future'),'server-info')
add('response-code',wrap(3,i(-42)),'response-code');add('response-text',wrap(3,s('Accepted 🙂')),'response-text');add('message',wrap(8,s('Synthetic log 🙂')),'message');add('unknown',wrap(123,b'\x00\xff\x01'),'unknown');add('empty-unknown',wrap(10,b''),'unknown')
out=dict(generator='Original Python struct source-layout vectors',profile='natnet-4.2',vectors=vectors,sourceReferenceNotExecuted=True)
p=root/'tests/fixtures/optitrack-reference.json';p.write_text(json.dumps(out,indent=2)+'\n',encoding='utf8');print(json.dumps(dict(vectors=len(vectors),file=str(p))))
