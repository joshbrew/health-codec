"""Original deterministic struct reference vectors;no vendor recordings/SDK required."""
import base64, json, random, struct
from pathlib import Path
rng = random.Random(20261027)
root = Path(__file__).resolve().parents[1]
vectors = []
def text(s):
    b=s.encode('utf8'); return struct.pack('>i',len(b))+b
def packet(code, payload, count=1, **kw):
    return b'MXTP'+code.encode()+struct.pack('>IBBIBBBB2BH',kw.get('sample',0xffffffff),kw.get('fragment',0x80),count,kw.get('time',123456),kw.get('character',7),23,2,40,0x42,0x81,len(payload))+payload
def add(code, payload, data, count=1, **kw):
    vectors.append(dict(type=code, bytes=base64.b64encode(packet(code,payload,count,**kw)).decode(), data=data))
def values(n): return [rng.randint(-8000,8000)/16 for _ in range(n)]
def row(code,index):
    fields={'01':[('position',3),('rotation',3)],'02':[('position',3),('orientation',4)],'05':[('position',3),('orientation',4)],'03':[('position',3)],'20':[('rotation',3)],'21':[('position',3),('velocity',3),('acceleration',3)],'22':[('orientation',4),('angularVelocity',3),('angularAcceleration',3)],'23':[('orientation',4),('freeAcceleration',3),('acceleration',3),('angularVelocity',3),('magneticField',3)]}[code]
    ids={'pointId':index+269} if code=='03' else {'parentPointId':index*256+13,'childPointId':index*256+512} if code=='20' else {'segmentId':index+1}
    native=dict(ids); packed=struct.pack('>'+'I'*len(ids),*ids.values())
    for name,n in fields:
        v=values(n); native[name]=v; packed+=struct.pack('>'+'f'*n,*v)
    native['finite']=True
    return packed,native
kinds={'01':('euler','segments'),'02':('quaternion','segments'),'03':('points','points'),'05':('unity','segments'),'20':('joints','joints'),'21':('linear','segments'),'22':('angular','segments'),'23':('trackers','trackers')}
for code,(kind,key) in kinds.items():
    for size in [1,3,23,127]:
        parts,rows=zip(*(row(code,i) for i in range(size)))
        add(code,b''.join(parts),{'kind':kind,key:list(rows)},size)
meta='name:Participant 🙂\nxmid:SYNTHETIC\nextra:a:b:c\nname:Duplicate\nempty:\nline-without-colon\n'
lines=[]
for line in meta.split('\n'):
    item={'text':line}
    if ':' in line: item.update(zip(('name','value'),line.split(':',1)))
    lines.append(item)
add('12',text(meta),dict(kind='metadata',text=meta,lines=lines))
add('13',struct.pack('>I',1)+text('Pelvis🙂')+struct.pack('>3fI',1.25,-2.5,3.75,0),dict(kind='scale',segments=[dict(name='Pelvis🙂',position=[1.25,-2.5,3.75],finite=True)],points=[]))
point=struct.pack('>HH',1,13)+text('Sacrum')+struct.pack('>I3f',0x80000001,0.5,1.5,2.5)
add('13',struct.pack('>II',0,1)+point,dict(kind='scale',segments=[],points=[dict(segmentId=1,pointId=13,name='Sacrum',flags=0x80000001,position=[0.5,1.5,2.5],finite=True)]))
add('24',struct.pack('>3f',0.25,-1.5,2.75),dict(kind='center-of-mass',position=[0.25,-1.5,2.75],finite=True))
add('25',text('12:34:56.789'),dict(kind='time-code',text='12:34:56.789'))
add('Af',bytes(range(32)),dict(kind='unknown'))
output=dict(generator='Original Python struct big-endian reference',seed=20261027,profile='mvn2019-cpp68',vectors=vectors)
path=root/'tests/fixtures/xsens-reference.json'
path.write_text(json.dumps(output,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
print(json.dumps(dict(vectors=len(vectors),file=str(path))))
