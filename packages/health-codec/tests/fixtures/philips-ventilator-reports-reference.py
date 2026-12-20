"""Independent F3 summary/settings frames,pressure words and humidity scalar expectations;no production JS/SDK/patient data."""
from pathlib import Path
import json,runpy,struct
ROOT=Path(__file__).parent
chunk=runpy.run_path(str(ROOT/'philips-prs1-reference.py'))['chunk']
vectors={}
def fixed(fv,base=2,modifier=2,words=(130,190,300),humidity=(0x63,0x13)):
    # Normalized body starts after the source's code. F3V0 inserts one extra byte before it.
    d=bytearray([0x00,base,modifier])+bytearray(struct.pack('<HHH',*words))+bytearray([3,1,2,0,47,10,16,0xa7,15,60,0x7e])
    if fv==0:d+=bytes([0x85,30,15,17]);return bytes([1])+d
    d+=bytes([*humidity,0x90,0x8f,0xe1,0xe2,0xe3]);return bytes(d)
def absolute(t,width,extra=(),third=0):return struct.pack('<H',t)+bytes([third,*extra])+bytes((i*13+5)%256 for i in range(width-3-len(extra)))
def make(name,fv,records,pairs=None):
    payload=b''.join(bytes([c])+d for c,d in records)
    if fv==6 and pairs is None:pairs=list(dict((c,len(d)) for c,d in records).items())
    v=chunk(version=3 if fv==6 else 2,family=3,fv=fv,ext=1,payload=payload,pairs=pairs or [])
    v.update(profile='f3v'+str(fv),codes=[c for c,d in records],recordHex=[d.hex() for c,d in records]);vectors[name]=v
for fv in [0,3]:
    make('f3v'+str(fv),fv,[(0,fixed(fv)),(2,absolute(59,3 if fv==0 else 5,extra=() if fv==0 else [0x43,0x15])),(3,absolute(120,9)),(1,absolute(121,3))])
    make('upper'+str(fv),fv,[(0,fixed(fv)),(2,absolute(2,3 if fv==0 else 5,extra=() if fv==0 else [0x40,0x20],third=1)),(1,absolute(3,3))])
    make('reverse'+str(fv),fv,[(0,fixed(fv)),(3,absolute(65535,9)),(1,absolute(0,3))])
    make('short'+str(fv),fv,[(0,fixed(fv)[:-1])]);make('unknown'+str(fv),fv,[(0,fixed(fv)),(5,b'')]);make('empty'+str(fv),fv,[])
    for i,w in enumerate([0,1,255,256,32767,32768,65535]):make('word'+str(fv)+'-'+str(w),fv,[(0,fixed(fv,words=(w,w,w)))])
for base in [0,1,2,4,255]:
    for modifier in [0,1,2,255]:make('mode-'+str(base)+'-'+str(modifier),3,[(0,fixed(3,base,modifier))])
def tlv(rows):return b''.join(bytes([c,len(d)])+bytes(d) for c,d in rows)
settings=[(0,[2]),(1,[2]),(2,[0]),(3,[49]),(4,[64]),(7,[96]),(8,[104]),(9,[240]),(0x19,[47]),(0x1e,[2,12,16]),(0x2c,[15]),(0x2d,[48]),(0x2e,[3]),(0x2f,[128]),(0x35,[0x4c,0xb0]),(0x36,[128]),(0x38,[5]),(0x39,[128]),(0x3b,[2]),(0x3c,[128]),(0x70,[])]
alarms=tlv([(0,[2]),(1,[1]),(2,[0]),(3,[0])])
def records6(s=None,extra=()):return [(0,b'\x10'),(1,tlv(settings) if s is None else s),(2,alarms),(4,struct.pack('<H',59)+bytes([0x4c,0xb0])),(5,struct.pack('<H',61)),(6,b'\xff'),(7,b'\xa1\xa2'),(8,b'\xb1\xb2'),(10,bytes(range(24))),*extra,(12,struct.pack('<H',2)+bytes([0x4c,0xb0])),(3,struct.pack('<H',3)+bytes([1,2,3,4,5]))]
make('f3v6',6,records6());make('unknown6',6,records6(extra=[(0x70,b'')]));make('inactive9',6,records6(extra=[(9,b'\x01')]));make('inactive11',6,records6(extra=[(11,b'\x01\x00')]))
make('duplicate6',6,records6(tlv([(0,[2]),(0,[2]),(1,[2]),(1,[2]),(4,[64]),(4,[65])])) )
make('conflict6',6,records6(tlv([(0,[2]),(0,[1]),(1,[2]),(0x2e,[3]),(0x2f,[1])])) )
make('absent6',6,records6(tlv([(1,[2]),(0x2e,[3]),(4,[64])])) )
make('order6',6,records6(tlv([(1,[2]),(0x2e,[3]),(0,[2]),(0x2e,[4])])) )
make('suffix6',6,records6(tlv([(4,[64,255]),(0x1e,[1,17,9]),(0x70,[99])])) )
for name,s in [('emptySettings6',b''),('oddTail6',bytes([0x70])),('overrun6',bytes([0x70,255,1])),('shortBackup6',tlv([(0x1e,[2,12])])),('shortHumidity6',tlv([(0x35,[0])])),('emptyKnown6',tlv([(0,[])]))]:make(name,6,records6(s))
make('unknownAlarm6',6,[(c,tlv([(2,[1]),(7,[]),(0,[255]),(0,[1,99])])) if c==2 else (c,d) for c,d in records6()])
make('shortAlarm6',6,records6(),pairs=[(c,8 if c==2 else len(d)) for c,d in records6()])
make('duplicateMap6',6,records6(),pairs=[(c,len(d)) for c,d in records6()]+[(4,4)])
make('shortFloor6',6,[(0,b'\x10')]);make('maskSuffix6',6,[(c,d+bytes([0xaa,0xbb])) if c==4 else (c,d) for c,d in records6()])
# All65536 custom humidity pairs using integer division/remainder independent of JS masks.
packets=[];truth=bytearray()
for start in range(0,65536,512):
    rows=[]
    for n in range(start,start+512):
        a,b=divmod(n,256);h=a%8;th=a//32%8;t=b%8;classic=b//128==1;adaptive=b//8%2==1;tube=b//16%2==1;nodata=(b//32%4)*32
        conflict=adaptive and (tube or classic);mode=255 if nodata or conflict else 2 if tube else 1 if adaptive else 0 if classic else 255
        active=255 if mode==255 else th if mode==2 else h
        unexpected=(a//128)*128+(a//16%2)*16+(a//8%2)*8
        truth.extend([h,th,t,int(a//64%2==1),unexpected,int(classic),int(adaptive),int(tube),nodata,int(conflict),mode,active,int(h>5 or th>5 or t>5)])
        rows.append((0,fixed(3,humidity=(a,b))))
    v=chunk(version=2,family=3,fv=3,ext=1,payload=b''.join(bytes([c])+d for c,d in rows));packets.append(bytes.fromhex(v['hex']))
(ROOT/'philips-ventilator-humidity.bin').write_bytes(b''.join(packets));(ROOT/'philips-ventilator-humidity-reference.bin').write_bytes(truth)
# Every V6 byte across pressure/tidal/backup/Flex values in one fixed-width repeated-settings native chunk.
scalarRows=[]
for i in range(256):scalarRows.append((1,tlv([(0,[2]),(1,[2]),(3,[i]),(4,[i]),(7,[i]),(8,[i]),(9,[i]),(0x19,[i]),(0x1e,[2,i,i]),(0x2e,[i])])))
scalar=chunk(version=3,family=3,fv=6,ext=1,payload=b''.join(bytes([c])+d for c,d in scalarRows),pairs=[(1,len(scalarRows[0][1]))]);(ROOT/'philips-ventilator-scalars.bin').write_bytes(bytes.fromhex(scalar['hex']))
(ROOT/'philips-ventilator-reports-reference.json').write_text(json.dumps(dict(generator='Independent Python struct/bitwise CRC and integer field/humidity expectations',vectors=vectors),indent=2)+'\n',encoding='utf-8')
print(str(len(vectors))+' F3 report vectors,65536 custom humidity pairs and256 V6 scalar settings slices generated')
