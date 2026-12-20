"""Independent ASV event envelopes and integer-millisecond timing;no JS,SDK or patient data."""
from pathlib import Path
import json,runpy,struct
ROOT=Path(__file__).parent
chunk=runpy.run_path(str(ROOT/'philips-prs1-reference.py'))['chunk']
vectors={}
def row(code,extra=(),delta=10,lag=0,duration_ms=None,opaque=False,candidate=False):
    return dict(code=code,data=struct.pack('<H',delta)+bytes(extra),delta=delta,lag=lag,duration_ms=duration_ms,opaque=opaque,candidate=candidate)
def make(name,fv,rows,pairs=None):
    sizes={};payload=bytearray();expected=[];total_ms=0;resolved=True
    for r in rows:
        code=r['code'];data=r['data'];sizes[code]=len(data);payload+=bytes([code])+data
        if not r.get('opaque'):total_ms+=r['delta']*1000
        else:resolved=False
        dur=r.get('duration_ms');lag_ms=r.get('lag',0)*1000
        onset=None if not resolved or r.get('candidate') else (total_ms-lag_ms-(dur or 0))/1000
        expected.append(dict(code=code,dataHex=data.hex(),delta=None if r.get('opaque') else r['delta'],sum=total_ms/1000,relative=total_ms/1000 if resolved else None,onset=onset,duration=None if dur is None else dur/1000))
    v=chunk(version=3 if fv==3 else 2,kind=0,family=5,fv=fv,ext=2,payload=payload,pairs=list(sizes.items()) if pairs is None and fv==3 else pairs or [])
    v.update(profile='f5v'+str(fv),expected=expected);vectors[name]=v
    return v
stats=[101,49,241,33,17,150,8,45,7,61,12]
def rows(fv):
    mapped=fv==3;v2=fv==2
    pressure=1 if mapped else 2;tb=2 if mapped else 4;pulse=4 if mapped else 3
    snore=9 if mapped else 11 if v2 else 10;pb=10 if mapped else 12 if v2 else 11;st=3 if mapped else 14 if v2 else 13
    result=[row(pressure,[255]),row(tb,[21],duration_ms=2100)]
    if fv==0:result.insert(0,row(0,[0x85]))
    else:result.append(row(pulse,[9]))
    result += [row(5,[200],lag=200),row(6,[4],lag=4),row(7,[99,5] if mapped else [5],lag=5)]
    if not mapped:result.append(row(8,[99,6] if fv<2 else [6],lag=6))
    result += [row(8 if mapped else 10 if v2 else 9,[7],lag=7),row(snore),row(pb,[0xff,0xff,255],lag=255,duration_ms=65535*2000)]
    if not v2:result.append(row(11 if mapped else 12,[1,0,3],lag=3,duration_ms=2000))
    result.append(row(st,stats[:10] if fv==0 else stats))
    if mapped:result += [row(13,[8],lag=8),row(14,[9],lag=9)]
    return result
for fv in range(4):
    make('f5v'+str(fv),fv,rows(fv));make('empty'+str(fv),fv,[])
    pb=10 if fv==3 else 12 if fv==2 else 11
    make('duration'+str(fv),fv,[row(pb,[*struct.pack('<H',w),255],delta=65535 if i==0 else 0,lag=255,duration_ms=w*2000) for i,w in enumerate([0,1,255,256,32767,32768,65535])])
    if fv<3:
        inactive=3 if fv==0 else 0 if fv==1 else 13
        make('inactive'+str(fv),fv,[row(inactive,[0])]);make('shortStats'+str(fv),fv,[row(13 if fv<2 else 14,stats[:9] if fv==0 else stats[:10])])
make('unknown3',3,[row(1,[100]),dict(code=0x70,data=bytes([0xff,0xff,9]),opaque=True),row(5,[4],lag=4)])
make('zeroUnknown3',3,[row(1,[100]),dict(code=0x70,data=b'',opaque=True),row(5,[4],lag=4)])
make('candidate3',3,[row(1,[100]),row(15,[40],delta=2,candidate=True),row(5,[4],lag=4)])
make('inactive0v3',3,[row(1,[100]),dict(code=0,data=bytes([1,0]),opaque=True),row(5,[4],lag=4)])
make('inactive12v3',3,[row(1,[100]),dict(code=12,data=bytes([1,0,9]),opaque=True),row(5,[4],lag=4)])
make('suffix3',3,[row(1,[100,254,253]),row(7,[99,5,252],lag=5)])
make('shortStats3',3,[row(3,stats[:10])]);make('shortHypopnea3',3,[row(7,[5])]);make('shortPb3',3,[row(10,[1,0])]);make('shortInactive0v3',3,[dict(code=0,data=bytes([1]),opaque=True)])
make('duplicateMap3',3,[row(5,[4],lag=4)],pairs=[(5,3),(5,3)])
make('missingMap3',3,[row(5,[4],lag=4)],pairs=[(1,3)])
# Every possible timed-breath byte,pressure/statistical byte in each profile;reference onset uses integer milliseconds.
scalar_truth=[]
for fv in range(4):
    packet_rows=[];truth=[];total_ms=0
    for i in range(256):
        packet_rows.append(row(2 if fv==3 else 4,[i],delta=1,duration_ms=i*100));total_ms+=1000
        truth.append(dict(durationMilliseconds=i*100,durationSeconds=i/10,onset=(total_ms-i*100)/1000,pressure=i/(10 if fv<2 else 8),tidalVolume=i*10))
        packet_rows.append(row(3 if fv==3 else 14 if fv==2 else 13,[i]*(10 if fv==0 else 11),delta=0))
    v=make('scalar'+str(fv),fv,packet_rows)
    (ROOT/('philips-asv-events-scalars-'+str(fv)+'.bin')).write_bytes(bytes.fromhex(v['hex']))
    del vectors['scalar'+str(fv)];scalar_truth.append(truth)
(ROOT/'philips-asv-events-reference.json').write_text(json.dumps(dict(generator='Independent Python struct/bitwise CRC and integer-millisecond timing',vectors=vectors,scalars=scalar_truth),indent=2)+'\n',encoding='utf-8')
print(str(len(vectors))+' ASV event vectors and2048 native exhaustive scalar records generated')
