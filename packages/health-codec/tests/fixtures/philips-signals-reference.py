"""Independent synthetic signal vectors: Python struct/bitwise CRC and slice-based channel expectations.
No JS implementation,SDK,patient files or copied loader code/tables.
"""
from pathlib import Path
import json, runpy, struct

ROOT = Path(__file__).parent
chunk = runpy.run_path(str(ROOT / 'philips-prs1-reference.py'))['chunk']
profiles = {'f0v2': (0,2,.1), 'f0v3': (0,3,.1), 'f0v4': (0,4,.1), 'f0v5': (0,5,.1), 'f0v6': (0,6,.1), 'f3v0': (3,0,.1), 'f3v3': (3,3,.1), 'f3v6': (3,6,.125), 'f5v0': (5,0,.1), 'f5v1': (5,1,.1), 'f5v2': (5,2,.125), 'f5v3': (5,3,.125)}
vectors = {}
def vector(name, mode='waveform', profile='f0v6', version=3, payload=bytes([0,127,128,255,42,0,255,1,2,3,4,5,128,200]), widths=(5,2), count=2, seconds=1):
    family,fv,gain=profiles[profile]
    v=chunk(version=version, kind=1, family=family, fv=fv, ext=5 if mode=='waveform' else 6, payload=payload, signals=tuple((i,n,8) for i,n in enumerate(widths)), count=count, seconds=seconds, trailing=0)
    frame=sum(widths);offset=0;channels=[]
    for i,width in enumerate(widths):
        raw=b''.join(payload[start+offset:start+offset+width] for start in range(0,len(payload),frame))
        role=('flow' if i==0 else 'maskPressure') if mode=='waveform' else ('pulse' if i==0 else 'oxygenSaturation')
        digital=list(struct.unpack(str(len(raw))+('b' if role=='flow' else 'B'),raw))
        scale=gain if role=='maskPressure' else 1
        values=[None if mode=='oximetry' and x>=254 else x*scale for x in digital]
        channels.append({'role':role,'digital':digital,'values':values,'gain':scale,'present':[int(x<254) for x in digital] if mode=='oximetry' else None,'outsideExpectedRange':[int(100<x<254) for x in digital] if role=='oxygenSaturation' else None,'offset':offset,'width':width})
        offset+=width
    decoded=sum(len(c['digital'])*9+(len(c['digital']) if c['present'] is not None else 0)+(len(c['digital']) if c['outsideExpectedRange'] is not None else 0) for c in channels)
    v.update(mode=mode,profile=profile,expected={'channels':channels,'bytesPerInterval':frame,'count':count,'seconds':seconds,'expectedBytes':frame*count,'complete':len(payload)//frame,'partial':len(payload)%frame,'absent':count-(len(payload)+frame-1)//frame,'decodedBytes':decoded})
    vectors[name]=v

vector('dual3')
vector('single2',version=2,profile='f0v2',widths=(5,),seconds=2,payload=bytes([0,127,128,255,42,1,2,3]))
vector('oxy3',mode='oximetry',widths=(1,1),count=6,seconds=2,payload=bytes([0,0,253,100,254,101,255,254,128,255,80,99]))
vector('oxyShort2',mode='oximetry',profile='f0v4',version=2,widths=(1,1),count=3,payload=bytes([70,98,254,255,253]))
vector('empty3',payload=b'')
for tail in range(7): vector('tail'+str(tail),count=3,payload=bytes(range(14+tail)))
allbytes=b''.join(bytes([i,i]) for i in range(256))
for profile in profiles:
    vector(profile+'Wave',profile=profile,widths=(1,1),count=256,payload=allbytes)
    vector(profile+'Oxy',profile=profile,mode='oximetry',widths=(1,1),count=256,payload=allbytes)
vector('allWave2',profile='f0v3',version=2,widths=(1,1),count=256,payload=allbytes)
# Physical u16 total-block bound:V2 interval header27 + body65506 + CRC2.
bound=chunk(version=2,kind=1,family=0,fv=3,ext=5,signals=((0,1,8),(1,1,8)),count=32753,seconds=1,trailing=0,payload=bytes(65506))
assert bound['blockBytes']==65535
(ROOT/'philips-signals-max.bin').write_bytes(bytes.fromhex(bound['hex']))
(ROOT/'philips-signals-reference.json').write_text(json.dumps({'generator':'Independent Python struct/CRC and sliced channel expectations','vectors':vectors},indent=2)+'\n',encoding='utf-8')
print(str(len(vectors))+' independent signal vectors and1maximum chunk generated')
