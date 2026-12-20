"""Original independent Python struct OSC vectors;no vendor SDK/data."""
import base64,json,struct
from pathlib import Path
root=Path(__file__).resolve().parents[1]
def string(v):
    b=v.encode('ascii')+b'\0';return b+b'\0'*((-len(b))%4)
def message(address,tags,values):
    out=string(address)+string(','+tags)
    for t,v in zip(tags,values):
        out+=string(v) if t=='s' else struct.pack('>'+{'i':'i','h':'q','f':'f','d':'d'}[t],v)
    return out
def bundle(messages,time=0xffffffffffffffff):return b'#bundle\0'+struct.pack('>Q',time)+b''.join(struct.pack('>i',len(m))+m for m in messages)
def floats(values):return list(struct.unpack('>'+'f'*len(values),struct.pack('>'+'f'*len(values),*values)))
vectors=[]
def add(name,msgs,expected,number=2147483647,tag='i',timecode=None):
    frame_values=[number,239.75]+(timecode or [])
    raw=bundle([message('/vicon/frame',tag+'f'+('i'*9 if timecode else ''),frame_values)]+msgs)
    vectors.append(dict(name=name,bytes=base64.b64encode(raw).decode(),frame=dict(numberType=tag,frameNumber=str(number) if tag=='h' else number,frameRate=239.75,timecode=timecode),records=expected))
for tag,n in [('i',2147483647),('i',-2147483648),('h',9223372036854775807),('h',-9223372036854775808)]:
    for tc in [None,[23,59,58,29,999,1,9,1000,-2147483648]]:add('frame-'+tag+'-'+str(n)+'-'+str(bool(tc)),[],[],n,tag,tc)
for subject in [None,'Subject1']:
    seg='/vicon/seg/'+((subject+'/') if subject else '')+'Pelvis';v=floats([1.25,-2.5,3.75,1,0,0,0,1,0,0,0,1])
    expected=dict(kind='segment',name='Pelvis',translation=v[:3],rotation=v[3:],finite=True,unit='native-unspecified',coordinateFrame='native-global-unmodified')
    if subject:expected['subject']=subject
    add('segment-'+str(subject),[message(seg,'f'*12,v)],[expected])
    marker='/vicon/marker/'+((subject+'/') if subject else '')+'Marker1';v=floats([0.1,-0.3,0.7]);expected=dict(kind='marker',name='Marker1',translation=v,finite=True,unit='native-unspecified')
    if subject:expected['subject']=subject
    add('marker-'+str(subject),[message(marker,'fff',v)],[expected])
v=floats([0.1,2.2,3.3]);add('unlabeled',[message('/vicon/unlabeled/00017','fff',v)],[dict(kind='unlabeled',index='00017',translation=v,finite=True,unit='native-unspecified')])
for count in [0,2,1000]:
    vals=floats([float(i)/16 for i in range(count*3)])
    expected=[dict(position=vals[i:i+2],radius=vals[i+2],finite=True) for i in range(0,len(vals),3)]
    add('centroids-'+str(count),[message('/vicon/2D/Camera23','i'+'f'*len(vals),[count]+vals)],[dict(kind='centroids',cameraId='Camera23',centroids=expected,unit='native-unspecified')])
for count in [0,3,4096]:
    vals=floats([float(i)/32 for i in range(count)])
    add('device-'+str(count),[message('/vicon/device/EMG/Analog/Ch1','i'+'f'*count,[count]+vals)],[dict(kind='device',device='EMG',output='Analog',component='Ch1',samples=vals,finite=[1]*count,unit='native-unspecified')])
add('unknown',[message('/vicon/future/name','s',['opaque:do-not-project'])],[dict(kind='unknown')])
mixed=[message('/vicon/seg/Subject1/Pelvis','f'*12,[1,2,3,1,0,0,0,1,0,0,0,1]),message('/vicon/device/EMG/Analog/Ch1','ifff',[3,1.5,2.5,3.5]),message('/vicon/device/PressurePad/Pressure/P1','iff',[2,500.25,501.75]),message('/vicon/marker/Subject1/Marker1','fff',[1,2,3])]
multi=bundle([message('/vicon/frame','hf'+'i'*9,[9223372036854775807,239.75,1,2,3,4,5,6,7,8,9])]+mixed,0x123456789abcdef0)
out=dict(generator='Original Python struct numeric OSC reference',profile='tracker-4.3-osc',vectors=vectors,mixed=base64.b64encode(multi).decode())
path=root/'tests/fixtures/vicon-reference.json';path.write_text(json.dumps(out,indent=2)+'\n',encoding='utf8');print(json.dumps(dict(vectors=len(vectors),file=str(path))))
