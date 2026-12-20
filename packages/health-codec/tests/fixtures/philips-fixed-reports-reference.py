"""Synthetic fixed report frames and independent Series50/60 scalar expectations;no SDK/patient/production-JS use."""
from pathlib import Path
import json,runpy,struct
ROOT=Path(__file__).parent
chunk=runpy.run_path(str(ROOT/'philips-prs1-reference.py'))['chunk']
vectors={}
def equipment(fv,kind='summary',mode=None,flex=None,humidity=None):
    # Primary fixed-settings offsets include the code byte;body mode is index1,not index2.
    if fv<=3:
        raw=bytes([0x71,3 if mode is None else mode,60,180,70,15,50,0x93 if flex is None else flex,0x85 if humidity is None else humidity[0],0xcb,1,0x56,0xaa])
        return raw if kind=='compliance' else raw+bytes([0xee,0x77])
    if fv==4:
        raw=bytes([0x81,0x80 if mode is None else mode,60,180,0,0,0x20,30,50,0x8a if flex is None else flex,*(humidity or [0xb3,0x0a]),0x5b,1,0x57,0,14,0xe1,0xe2,0xe3,0xe4,0xe5,0xe6,0xaa])
        return raw
    return bytes([0x71,0x40 if mode is None else mode,60,180,0,0,0x20,30,50,0xe1 if flex is None else flex,*(humidity or [5,0x60]),0x99,0x88,0xaa])
def timed(delta,width,tail=()):
    data=struct.pack('<H',delta)+bytes(tail)
    return data+bytes((i*7)&255 for i in range(width-len(data)))
def make(name,fv,kind,records):
    raw=b''.join(bytes([code])+data for code,data in records)
    v=chunk(version=2,kind=0,family=0,fv=fv,ext=1 if kind=='summary' else 0,payload=raw)
    v.update(profile='f0v'+str(fv),reportKind=kind,codes=[c for c,d in records],recordHex=[d.hex() for c,d in records]);vectors[name]=v
for fv in [2,3,4,5]:
    for kind in ['summary','compliance']:
        if fv==5 and kind=='summary':continue
        if fv<=3:records=[(0,equipment(fv,kind)),(2,timed(59,2)),(3,timed(61,33 if kind=='summary' else 2)),(1,timed(1,5,[0x44,0x55,0x83]))]
        elif fv==4:
            on=timed(59,7,[0xa1,0xb2,0xc3,0xb3,0x0a]) if kind=='summary' else timed(59,4,[0xb3,0x0a])
            records=[(0,equipment(fv,kind)),(2,on),(3,timed(61,36 if kind=='summary' else 2))]
            if kind=='summary':records.append((4,timed(65535,2)))
            records += [(7,timed(2,4,[0x94,0x11])),(1,timed(1,7))]
        else:records=[(0,equipment(fv,kind)),(2,timed(59,4,[5,0x60])),(3,timed(61,15)),(7,timed(2,4,[0,0x70])),(1,timed(1,7))]
        make('f0v'+str(fv)+'-'+kind,fv,kind,records)
for fv in [2,3,4,5]:
    kind='compliance' if fv==5 else 'summary'
    make('clock'+str(fv),fv,kind,[(5,struct.pack('<I',0xffffffff))])
    if fv!=5:make('clear'+str(fv),fv,'summary',[(6,b'')])
make('clear4-compliance',4,'compliance',[(6,b'')])
make('unknown2',2,'summary',[(0,equipment(2)),(0x77,b'')])
make('truncated2',2,'compliance',[(0,equipment(2,'compliance')[:-1])])
make('truncated4',4,'summary',[(0,equipment(4)[:-1])])
make('peek5',5,'compliance',[(0,equipment(5)),(2,timed(1,4,[5,0x60]))])
make('unknown5clear',5,'compliance',[(6,b'')])
make('inactive4elapsed',4,'compliance',[(4,b'')])
make('clockBarrier4',4,'summary',[(5,struct.pack('<I',0x80000000)),(2,timed(1,7,[1,2,3,0x94,0x11])),(1,timed(2,7))])
for mode in [0,0x20,0x40,0x60,0x80,0xa0,255]:make('mode4-'+str(mode),4,'summary',[(0,equipment(4,mode=mode))])
for mode in [0,1,2,3,255]:make('mode2-'+str(mode),2,'summary',[(0,equipment(2,mode=mode))])
amb=bytearray(equipment(4,mode=0xa0));amb[4:6]=bytes([90,100]);make('checkSlots4',4,'summary',[(0,bytes(amb))])
make('repeated4',4,'summary',[(0,equipment(4,mode=0)),(0,equipment(4,mode=0x40))])
make('empty2',2,'summary',[])
series50=[];truth50=bytearray()
for h in range(256):
    series50.append(bytes([0])+equipment(2,humidity=[h]))
    truth50.extend([h//128,h%8,h%128//8*8,int(h%8>5)])
(ROOT/'philips-fixed-series50.bin').write_bytes(bytes.fromhex(chunk(version=2,kind=0,family=0,fv=2,ext=1,payload=b''.join(series50))['hex']))
(ROOT/'philips-fixed-series50-reference.bin').write_bytes(truth50)
# All Series60 bytes through bounded native V4 equipment records;each truth row uses division/remainder independent of JS bit masks.
truth=bytearray();packets=[]
for start in range(0,65536,512):
    records=[]
    for n in range(start,start+512):
        a,b=divmod(n,256);h=a%8;th=(a//16)%8;t=a//128+(b%4)*2
        classic=(b//64)%2;adaptive=(b//4)%2;heated=(b//8)%2;nodata=(b//16)%2
        conflict=int((heated and adaptive) or (adaptive and classic))
        mode=255 if nodata or conflict else 2 if heated else 1 if adaptive else 0 if classic else 255
        active=255 if mode==255 else th if mode==2 else h
        truth.extend([h,th,t,classic,adaptive,heated,nodata,(b//32)%2,a%16//8*8,b//128*128,mode,active,conflict,int(h>5 or th>5 or t>5)])
        records.append((0,equipment(4,humidity=[a,b])))
    body=b''.join(bytes([c])+d for c,d in records)
    packets.append(bytes.fromhex(chunk(version=2,kind=0,family=0,fv=4,ext=1,payload=body)['hex']))
(ROOT/'philips-fixed-humidity.bin').write_bytes(b''.join(packets))
(ROOT/'philips-fixed-humidity-reference.bin').write_bytes(truth)
(ROOT/'philips-fixed-reports-reference.json').write_text(json.dumps({'generator':'Independent Python struct/bitwise CRC and integer Series60 expectations','vectors':vectors},indent=2)+'\n',encoding='utf-8')
print(str(len(vectors))+' fixed report vectors and128native chunks/all65536Series60 scalar cases generated')
