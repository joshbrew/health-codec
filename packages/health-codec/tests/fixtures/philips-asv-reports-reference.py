"""Independent synthetic ASV frames and integer expectations;no production JS,SDK or patient data."""
from pathlib import Path
import json,runpy,struct
ROOT=Path(__file__).parent
chunk=runpy.run_path(str(ROOT/'philips-prs1-reference.py'))['chunk']
vectors={}
def equipment(fv,flex=0x83,backup=(2,12,17),pressure=(240,49,121,19,81)):
    # Code-relative source offset2 is body offset1. Unique byte values expose accidental +/-1 shifts.
    return bytes([0x71,*pressure,*backup,15,47,flex,*([0x85] if fv==0 else [0x94,0x11]),0x5b,0x41,1,80,2])
def timed(delta,width,tail=()):return struct.pack('<H',delta)+bytes(tail)+bytes((i*11+3)%256 for i in range(width-2-len(tail)))
def make(name,fv,records,pairs=None):
    body=b''.join(bytes([code])+data for code,data in records)
    if fv==3 and pairs is None:pairs=list(dict((code,len(data)) for code,data in records).items())
    v=chunk(version=3 if fv==3 else 2,family=5,fv=fv,ext=1,payload=body,pairs=pairs or [])
    v.update(profile='f5v'+str(fv),codes=[c for c,d in records],recordHex=[d.hex() for c,d in records]);vectors[name]=v
for fv in range(3):
    records=[(0,equipment(fv)),(2,timed(59,3 if fv==0 else 5)),(3,timed(61,[31,32,34][fv])),(7,timed(65535,2)),(8,timed(1,2))]
    if fv:records.append((9,timed(2,4,[0xb3,0x0a])))
    records.append((1,timed(3,4 if fv==0 else 7,[0x55,0x83] if fv==0 else [])))
    make('f5v'+str(fv),fv,records)
    make('clock'+str(fv),fv,[(5,struct.pack('<I',0xffffffff)),(7,timed(1,2))])
    make('clear'+str(fv),fv,[(6,b'')])
    make('unknown'+str(fv),fv,[(0,equipment(fv)),(4,b'')])
    make('short'+str(fv),fv,[(0,equipment(fv)[:-1])])
    make('empty'+str(fv),fv,[])
def tlv(entries):return b''.join(bytes([c,len(d)])+bytes(d) for c,d in entries)
allsettings=[(0,[0]),(1,[1]),(10,[240,49,121,19,81]),(20,[2,12,17]),(0x2b,[128]),(0x2c,[15]),(0x2d,[47]),(0x2e,[32,6]),(0x2f,[0]),(0x35,[0x4c,0xb0]),(0x36,[128]),(0x38,[5]),(0x39,[128]),(0x3b,[2]),(0x3c,[128]),(0x3d,[128]),(0x70,[])]
alarms=tlv([(0,[4]),(1,[3]),(2,[2])])
def records3(settings=None,extras=()):return [(0,b'\x71'),(1,tlv(allsettings) if settings is None else settings),(9,alarms),(3,timed(59,4,[0x4c,0xb0])),(4,timed(61,2)),(5,bytes([40,35,36,23])),(6,bytes(range(30))),*extras,(8,timed(2,4,[0x4c,0xb0])),(2,timed(3,9))]
make('f5v3',3,records3())
make('unknown3',3,records3(extras=[(0x70,bytes([0xff,0xff]))]))
make('inactive7',3,records3(extras=[(7,struct.pack('<H',123))]))
make('duplicates3',3,records3(tlv([(0,[0]),(0,[0]),(10,[240,49,121,19,81]),(10,[1,2,3,4,5]),(0x2f,[128]),(0x70,[])])))
make('conflict3',3,records3(tlv([(0,[0]),(0,[1]),(0x3d,[1])])) )
make('absentMode3',3,records3(tlv([(10,[240,49,121,19,81]),(20,[0,255,255])])) )
make('suffix3',3,records3(tlv([(10,[240,49,121,19,81,0xee]),(0x70,[0xaa])])) )
for name,settings in [('shortPressure3',tlv([(10,[1,2,3,4])])),('shortBackup3',tlv([(20,[2,12])])),('shortFlex3',tlv([(0x2e,[32])])),('oddTail3',bytes([0x70])),('overrun3',bytes([0x70,255,1])),('emptyKnown3',tlv([(0,[])]))]:make(name,3,records3(settings))
make('emptySettings3',3,records3(b''))
make('shortAlarm3',3,records3(),pairs=[(0,1),(1,len(tlv(allsettings))),(9,8),(3,4),(4,2),(5,4),(6,30),(8,4),(2,9)])
make('unknownAlarm3',3,[(c,tlv([(7,[]),(2,[255]),(2,[1,99])])) if c==9 else (c,d) for c,d in records3()])
make('maskSuffix3',3,[(c,d+bytes([0xaa,0xbb])) if c==3 else (c,d) for c,d in records3()])
make('small3',3,[(0,b'\x71')])
make('duplicateMap3',3,records3(),pairs=[(c,len(d)) for c,d in records3()]+[(3,4)])
# Exhaustive raw Flex bytes through each older native settings layout,plus each possible pressure/rate byte.
scalar_truth=[]
for fv in range(3):
    rows=[(0,equipment(fv,flex=i,pressure=(i,i,i,i,i),backup=(2,i,i))) for i in range(256)]
    packet=chunk(version=2,family=5,fv=fv,ext=1,payload=b''.join(bytes([c])+d for c,d in rows))
    (ROOT/('philips-asv-scalars-'+str(fv)+'.bin')).write_bytes(bytes.fromhex(packet['hex']))
    rows=[]
    for i in range(256):
        valid=i//128==1;lock=i%128//64==1;rise=i%16//8==1;level=i%4;reserved=(i//16%4)*16+(i//4%2)*4
        ambiguous=fv==2 or not valid or level==0 or reserved!=0 or (fv==0 and (lock or rise))
        rows.append(dict(digital=i,valid=valid,locked=lock,rise=rise,level=level,reserved=reserved,ambiguous=bool(ambiguous),mode=None if ambiguous else 'rise-time' if rise else 'bi-flex',pressure=i/(8 if fv==2 else 10)))
    scalar_truth.append(rows)
(ROOT/'philips-asv-reports-reference.json').write_text(json.dumps(dict(generator='Independent Python struct/bitwise CRC and integer scalar expectations',vectors=vectors,scalars=scalar_truth),indent=2)+'\n',encoding='utf-8')
print(str(len(vectors))+' ASV report vectors and768 native scalar/settings rows generated')
