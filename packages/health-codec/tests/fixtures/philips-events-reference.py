"""Independent synthetic PRS1 event frames and onset/duration expectations;no JS/vendor/runtime execution."""
from pathlib import Path
import json,runpy,struct
ROOT=Path(__file__).parent
chunk=runpy.run_path(str(ROOT/'philips-prs1-reference.py'))['chunk']
profiles={'f0v2':(2,2,1),'f0v4':(2,4,2),'f0v6':(3,6,2)}
vectors={}
def make(name,profile,rows,pairs=None):
    version,fv,multiplier=profiles[profile]
    sizes={};payload=bytearray();expected=[];known_sum=0;resolved=True
    for code,data,delta,lag,duration,uncertain in rows:
        if code in sizes:assert sizes[code]==len(data)
        sizes[code]=len(data);payload.extend(bytes([code])+data)
        if delta is not None:known_sum+=delta
        if uncertain=='barrier':resolved=False
        onset=None if not resolved or uncertain else known_sum-lag-(duration or 0)
        expected.append({'code':code,'delta':delta,'sum':known_sum,'relative':known_sum if resolved else None,'onset':onset,'duration':duration,'dataHex':data.hex()})
    v=chunk(version=version,kind=0,family=0,fv=fv,ext=2,payload=payload,pairs=tuple(sizes.items())if pairs is None else pairs)
    v.update(profile=profile,expected=expected);vectors[name]=v
    return v
def timed(code,*data,delta=10,lag=0,duration=None,uncertain=False):return(code,struct.pack('<H',delta)+bytes(data),delta,lag,duration,uncertain)
def rows(profile):
    old=profile=='f0v2';m=profiles[profile][2]
    result=[timed(2 if old else 1,100),timed(3 if old else 2,80,160)]
    if old:result.insert(0,timed(0,0x90))
    else:result.append(timed(3,95))
    result += [timed(4,7),timed(5,2,lag=2),timed(6,9,lag=9),timed(7,3,lag=3),timed(10,4,lag=4),timed(11,99,5,lag=5),timed(12,6,lag=6),timed(13)]
    result += [timed(14,3,0,2,uncertain=True),timed(15,7,0,4,lag=4,duration=7*m),timed(16,9,0,5,lag=5,duration=9*m)]
    result += [timed(17,*([33,4]if old else[33,4,101])),(18,bytes([1,80,0x34,0x12]),None,0,None,False)]
    if profile=='f0v6':result += [timed(20,8,lag=8),timed(21,9,lag=9)]
    return result
for profile in profiles:make(profile,profile,rows(profile))
make('unknownV6','f0v6',[timed(1,100),(0x80,bytes([1,0,255]),None,0,None,'barrier'),timed(6,3,lag=3)])
make('zeroUnknownV6','f0v6',[timed(1,100),(0x80,b'',None,0,None,'barrier'),timed(6,3,lag=3)])
make('adjustmentV2','f0v2',[timed(2,100),(1,struct.pack('<h',-52),None,0,None,'barrier'),timed(6,3,lag=3)])
make('unknownV2','f0v2',[timed(2,100),(0x77,bytes([0,0,1]),None,0,None,'barrier')])
make('unknownV4','f0v4',[timed(1,100),(0x77,bytes([0,0,1]),None,0,None,'barrier')])
make('extensionsV6','f0v6',[timed(6,9,254,253,lag=9),timed(11,99,5,252,lag=5)])
make('shortV6','f0v6',[(6,bytes([1,0]),None,0,None,False)])
make('duplicateHeaderV6','f0v6',[timed(6,9,lag=9)],pairs=((6,3),(6,3)))
for profile in profiles:
    m=profiles[profile][2];records=[]
    for i,word in enumerate([0,1,255,256,32767,32768,65535]):
        for code in [15,16]:records.append(timed(code,*struct.pack('<H',word),255,delta=65535 if i==0 and code==15 else 0,lag=255,duration=word*m))
    make('duration-'+profile,profile,records)
make('emptyV6','f0v6',[])
make('truncatedV2','f0v2',[(3,bytes([1,0,80]),None,0,None,False)])
make('snoresUnknownV6','f0v6',[(18,bytes([255,255,255,255]),None,0,None,False)])
(ROOT/'philips-events-reference.json').write_text(json.dumps({'generator':'Independent Python struct/bitwise CRC and integer onset/duration expectations','vectors':vectors},indent=2)+'\n',encoding='utf-8')
print(str(len(vectors))+' independent native event vectors generated')
