"""Independent F3 interval/timed native frames and integer reference timing;no JS/SDK/patient files."""
from pathlib import Path
import json,runpy,struct
ROOT=Path(__file__).parent
chunk=runpy.run_path(str(ROOT/'philips-prs1-reference.py'))['chunk']
vectors={}
def interval_row(ipap=300,epap=130,tail=(33,45,27,150,17,71,0x0f,8,0xa7,3,4,5)):
    return struct.pack('<HH',ipap,epap)+bytes(tail)
def interval(name,fv,rows,count=None,seconds=120,signals=None,version=2,kind=1):
    payload=b''.join(rows)
    if signals is None:signals=[(i,1,8) for i in range(16)]
    v=chunk(version=version,kind=kind,family=3,fv=fv,ext=2,payload=payload,count=len(rows) if count is None else count,seconds=seconds,signals=signals,trailing=255)
    v.update(profile='f3v'+str(fv),recordsHex=[r.hex() for r in rows]);vectors[name]=v;return v
for fv in [0,3]:
    interval('f3v'+str(fv),fv,[interval_row(),interval_row(65535,0,tail=(255,255,255,255,255,255,255,255,0xee,11,12,13))])
    interval('empty'+str(fv),fv,[],signals=[])
    interval('badCount'+str(fv),fv,[interval_row()],count=2)
    interval('partial'+str(fv),fv,[interval_row()[:-1]])
    interval('badSeconds'+str(fv),fv,[interval_row()],seconds=60)
    interval('badWidth'+str(fv),fv,[interval_row()],signals=[(255,2,8)])
    interval('normal'+str(fv),fv,[interval_row()],kind=0)
    interval('v3Header'+str(fv),fv,[interval_row()],version=3)
    interval('noDescriptors'+str(fv),fv,[interval_row()],signals=[])
    interval('duplicateDescriptors'+str(fv),fv,[interval_row()],signals=[(7,1,8),(7,1,8)])
    interval('zeroCountNonempty'+str(fv),fv,[interval_row()],count=0)
    interval('maxCount'+str(fv),fv,[interval_row()],count=65535)
def row(code,extra=(),delta=10,lag=0,duration_ms=None,unknown=False):return dict(code=code,data=struct.pack('<H',delta)+bytes(extra),delta=delta,lag=lag,duration_ms=duration_ms,unknown=unknown)
def timed(name,rows,pairs=None):
    payload=bytearray();sizes={};expect=[];total_ms=0;resolved=True
    for r in rows:
        code=r['code'];d=r['data'];sizes[code]=len(d);payload+=bytes([code])+d
        if r.get('unknown'):resolved=False
        else:total_ms+=r['delta']*1000
        duration=r.get('duration_ms');onset=None if not resolved else (total_ms-r.get('lag',0)*1000-(duration or 0))/1000
        expect.append(dict(code=code,dataHex=d.hex(),delta=None if r.get('unknown') else r['delta'],sum=total_ms/1000,relative=total_ms/1000 if resolved else None,onset=onset,duration=None if duration is None else duration/1000))
    v=chunk(version=3,kind=0,family=3,fv=6,ext=2,payload=payload,pairs=list(sizes.items()) if pairs is None else pairs)
    v.update(profile='f3v6',expected=expect);vectors[name]=v;return v
stats=[0xab,49,101,33,17,150,8,45,0xc1,0xd2,7,12]
timed('f3v6',[row(1,[21],duration_ms=2100),row(2,stats),row(3,[9]),row(4,[200],lag=200),row(5,[4],lag=4),row(6,[99,5],lag=5),row(7,[255,255,255],lag=255,duration_ms=131070000),row(8,[7],lag=7),row(9,[1,0,3],lag=3,duration_ms=2000),row(10,[8],lag=8),row(11,[9],lag=9),row(12),row(13)])
timed('empty6',[])
for code in [0,14,15,0x70]:timed('unknown-'+str(code),[row(1,[21],duration_ms=2100),dict(code=code,data=bytes([255,255]),unknown=True),row(12)])
timed('zeroUnknown6',[row(1,[21],duration_ms=2100),dict(code=0x70,data=b'',unknown=True),row(13)])
timed('duration6',[row(c,[*struct.pack('<H',w),255],delta=65535 if i==0 and c==7 else 0,lag=255,duration_ms=w*2000) for i,w in enumerate([0,1,255,256,32767,32768,65535]) for c in [7,9]])
for name,rows in [('shortStats6',[row(2,stats[:-1])]),('shortHypopnea6',[row(6,[5])]),('shortPb6',[row(7,[1,0])]),('shortAlarm6',[dict(code=12,data=b'\x01',unknown=True)]),('shortInactive6',[dict(code=14,data=b'\x01',unknown=True)])]:timed(name,rows)
timed('suffix6',[row(1,[21,254,253],duration_ms=2100),row(2,stats+[252,251]),row(12,[250])])
timed('missingMap6',[row(12)],pairs=[(13,2)]);timed('duplicateMap6',[row(12)],pairs=[(12,2),(12,2)])
# Every16bit pressure word in both older profiles,512rows per native chunk;no per-interval timestamp assumptions.
for fv in [0,3]:
    packets=[]
    for start in range(0,65536,512):
        rows=[interval_row(i,65535-i) for i in range(start,start+512)]
        v=chunk(version=2,kind=1,family=3,fv=fv,ext=2,payload=b''.join(rows),count=512,seconds=120,signals=[(i,1,8) for i in range(16)],trailing=255)
        packets.append(bytes.fromhex(v['hex']))
    (ROOT/('philips-ventilator-interval-words-'+str(fv)+'.bin')).write_bytes(b''.join(packets))
scalar_truth=[]
for fv in [0,3]:
    rows=[interval_row(i*257,i*257,tail=[i]*12) for i in range(256)]
    v=interval('scalars'+str(fv),fv,rows);del vectors['scalars'+str(fv)]
    (ROOT/('philips-ventilator-interval-scalars-'+str(fv)+'.bin')).write_bytes(bytes.fromhex(v['hex']))
    scalar_truth.append([dict(alarmApnea=bool(i%2) if fv==0 else None,alarmDisconnect=bool(i//2%2) if fv==0 else None,alarmLowMv=bool(i//4%2) if fv==0 else None,alarmLowPressure=bool(i//8%2),alarmUnknown=i//16*16 if fv==0 else i-i//8%2*8) for i in range(256)])
scalar_rows=[];scalar_timing=[];total_ms=0
for i in range(256):
    scalar_rows += [row(1,[i],delta=1,duration_ms=i*100),row(2,[i]*12,delta=0)]
    total_ms+=1000;scalar_timing.append(dict(milliseconds=i*100,seconds=i/10,onset=(total_ms-i*100)/1000))
v=timed('scalars6',scalar_rows);del vectors['scalars6'];(ROOT/'philips-ventilator-event-scalars.bin').write_bytes(bytes.fromhex(v['hex']))
(ROOT/'philips-ventilator-events-reference.json').write_text(json.dumps(dict(generator='Independent Python struct/bitwise CRC and integer timing/alarm expectations',vectors=vectors,intervalScalarTruth=scalar_truth,timedScalarTruth=scalar_timing),indent=2)+'\n',encoding='utf-8')
print(str(len(vectors))+' F3interval/event vectors,131072native word rows and1024scalar records generated')
