"""Synthetic F0V6 native records and independent scalar reference;no JS/vendor execution or patient files."""
from pathlib import Path
import json, runpy, struct
ROOT=Path(__file__).parent
chunk=runpy.run_path(str(ROOT/'philips-prs1-reference.py'))['chunk']
def tlv(code,*data):return bytes([code,len(data),*data])
def timed(seconds,*tail):return struct.pack('<H',seconds)+bytes(tail)
def report(records,kind='summary',pairs=None,**options):
    lengths={}
    for code,data in records:
        if code in lengths:assert lengths[code]==len(data)
        lengths[code]=len(data)
    pairs=tuple(lengths.items()) if pairs is None else pairs
    return chunk(version=3,kind=0,family=0,fv=6,ext=1 if kind=='summary' else 0,payload=b''.join(bytes([code])+data for code,data in records),pairs=pairs,**options)
settings=b''.join([tlv(0,0),tlv(1,3,0x20),tlv(0x0a,100),tlv(0x0c,40,200,90),tlv(0x0d,50,180),tlv(0x0e,160,100),tlv(0x0f,40,250,20,80),tlv(0x10,14,60,160),tlv(0x2a,0),tlv(0x2b,0x80),tlv(0x2c,30),tlv(0x2d,50),tlv(0x2e,0x90),tlv(0x2f,0x80),tlv(0x30,3),tlv(0x35,0x54,0xb4),tlv(0x36,0),tlv(0x38,5),tlv(0x39,0x80),tlv(0x3b,2),tlv(0x3c,0x80),tlv(0x3e,0x80),tlv(0x3f,0),tlv(0x40,3),tlv(0x42,0x80),tlv(0x43,0x3c),tlv(0x44,0xff),tlv(0x45,45),tlv(0x46,4),tlv(0x48,2),tlv(0x4a,0),tlv(0x4b,0x80),tlv(0xfe,1,2,3),tlv(0xfd)])
vectors={}
def add(name,records,kind='summary',**opts):
    v=report(records,kind,**opts);v['mode']=kind;v['codes']=[c for c,d in records];vectors[name]=v
summary=[(0,bytes([7,2,8,20])),(1,settings),(3,timed(5,0x54,0xb4)),(4,timed(60)),(5,bytes(range(4))),(6,b'\x5a'),(7,bytes(range(4))),(8,bytes(range(31))),(9,timed(7)),(10,timed(3,0x90,0x6c)),(11,timed(2,*range(9))),(12,b'\x46'),(13,b'\x00\x00'),(14,bytes(range(6))),(2,timed(1,8,20,1,34,2,0,0,9,10,11))]
add('summary',summary)
add('compliance',[(0,b'\x07'),(1,settings),(3,timed(5,0x54,0xb4)),(4,timed(60)),(7,bytes(range(8))),(6,timed(3,0x90,0x6c)),(2,timed(1,8,20,1,34,2,0,0))],'compliance')
add('unknownGap',summary[:3]+[(0xee,b'\x00\x01')]+summary[3:])
add('complianceGap',[(0,b'\x07'),(1,settings),(3,timed(5,0x54,0xb4)),(5,b'\x02\x00'),(4,timed(60)),(7,bytes(range(8))),(2,timed(1,8,20,1,34,2,0,0))],'compliance')
padding=(8,bytes(31))
def settings_case(name,data):add(name,[(0,b'\x01'),(1,data),(8,bytes(39)),(2,timed(1,0,0,0,0,0,0,0))])
settings_case('duplicateModes',tlv(0,0)+tlv(0,2)+tlv(0x2e,0x90)+tlv(0x2f,0)+tlv(0x2f,0x80))
settings_case('identicalModes',tlv(0,2)+tlv(0,2)+tlv(0x2e,0x90))
settings_case('missingMode',tlv(0x2e,0x90)+tlv(0x2c,30))
settings_case('lateMode',tlv(0x2e,0x90)+tlv(0,2))
settings_case('extensions',tlv(0,0,201)+tlv(0x0a,100,202,203)+tlv(0x35,0x54,0xb4,204)+tlv(0xfa,1,2))
settings_case('targetTime',b''.join(tlv(0x45,d) for d in [0,1,40,45,100,41,255]))
settings_case('unknownValues',tlv(0,255)+tlv(0x2f,1)+tlv(0x2b,1)+tlv(0x46,255)+tlv(0x35,255,255))
settings_case('oddTail',tlv(0,0)+b'\x35')
settings_case('shortKnown',tlv(0x0f,1,2,3))
settings_case('overrun',bytes([0x35,9,1,2]))
add('repeatedSettings',[(0,b'\x01'),(1,tlv(0,0)*20),(1,tlv(0,0)*20),padding])
# Unknown zero-length outer records still advance;unknown nested zero-length settings are preserved structurally.
add('zeroUnknown',[(0,b'\x01'),(0xef,b''),padding,padding,(2,timed(65535,0,0,0,0,0,0,0))])
add('duplicateHeader',summary,pairs=tuple((c,len(d))for c,d in summary)+((1,len(settings)),))
add('flexMatrix',[(1,tlv(0,m)+tlv(0x2e,f)) for m in range(5) for f in [0,0x80,0x90,0xa0,0xb0,0xff]])
# All65536 humidity byte pairs:independent integer division/remainder field expectations.
truth=bytearray();packets=[]
for start in range(0,65536,2048):
    records=[]
    for n in range(start,start+2048):
        a,b=divmod(n,256);m=a//32;h=(a//4)%8;th=(b//4)%8;t=b//32
        present=0 if m==4 else 1 if m<=5 else 2
        active=255 if present!=1 else th if m==2 else h
        truth.extend([m,h,th,t,a%4,b%4,present,active,int(h==th),int(h>5 or th>5),int(m==2 and t>5)])
        records.append((1,tlv(0x35,a,b)))
    packets.append(bytes.fromhex(report(records)['hex']))
(ROOT/'philips-reports-humidity.bin').write_bytes(b''.join(packets))
(ROOT/'philips-reports-humidity-reference.bin').write_bytes(truth)
(ROOT/'philips-reports-reference.json').write_text(json.dumps({'generator':'Independent Python struct/bitwise CRC,synthetic F0V6 records and integer scalar expectations','vectors':vectors},indent=2)+'\n',encoding='utf-8')
print(str(len(vectors))+' native report vectors,32humidity chunks and65536independent byte-pair expectations generated')
