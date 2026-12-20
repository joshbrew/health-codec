"""Independent synthetic PRS1 envelopes: struct packing and bit-at-a-time CRCs.
No vendor patient files,SDKs,OSCAR source/tables,or production JavaScript imports.
"""
from pathlib import Path
import json, struct

ROOT=Path(__file__).parent
def checksum(version,data):
    if version==2:
        crc=0
        for value in data:
            crc^=value
            for _ in range(8): crc=(crc>>1)^0x8408 if crc&1 else crc>>1
        return crc
    crc=0xffffffff
    for value in data:
        for byte in (0,0,0,value):
            crc^=byte<<24
            for _ in range(8): crc=((crc<<1)^0x04c11db7)&0xffffffff if crc&0x80000000 else (crc<<1)&0xffffffff
    return crc

def chunk(version=3,kind=0,payload=b'\x00\xff\x01\x80\x7f',family=0,fv=6,ext=1,sid=0xffffffff,stamp=0x80000000,pairs=(),signals=(),count=3,seconds=2,trailing=126):
    if kind==0: extra=bytes([len(pairs)])+b''.join(bytes(p)for p in pairs) if version==3 else b''
    else:
        extra=struct.pack('<HBB',count,seconds,len(signals))
        for code,samples,bits in signals: extra+=struct.pack('<BH',code,samples)+(bytes([bits])if version==3 else b'')
        extra+=bytes([trailing])
    n=15+len(extra)+1+len(payload)+(2 if version==2 else 4)
    header=struct.pack('<BHBBBBII',version,n,kind,family,fv,ext,sid,stamp)+extra
    header+=bytes([sum(header)&255])
    crc=checksum(version,payload)
    raw=header+payload+crc.to_bytes(2 if version==2 else 4,'little')
    return {'hex':raw.hex(),'headerHex':header.hex(),'payloadHex':payload.hex(),'crc':crc,'headerBytes':len(header),'blockBytes':n,'version':version,'type':kind,'family':family,'familyVersion':fv,'extension':ext,'sessionId':sid,'timestampSeconds':stamp}

vectors={
    'normal2':chunk(version=2,payload=b'123456789',fv=3,sid=0x80000000,stamp=0xffffffff),
    'normal3':chunk(pairs=((0,2),(7,3),(7,4),(255,0))),
    'interval2':chunk(version=2,kind=1,ext=5,signals=((7,2,0),(7,3,0))),
    'interval3':chunk(kind=1,ext=5,signals=((3,25,8),(9,1,16)),seconds=0,trailing=255),
    'empty2':chunk(version=2,payload=b''),
    'empty3':chunk(payload=b''),
    'allBytes3':chunk(payload=bytes(range(256))),
}
assert vectors['normal2']['crc']==0x2189
for name,args in {
    'philips-prs1-max-chunk.bin':dict(version=2,payload=bytes((n*7)&255 for n in range(65517))),
    'philips-prs1-max-pairs.bin':dict(payload=b'',pairs=tuple((i%32,i)for i in range(255))),
    'philips-prs1-max-signals.bin':dict(kind=1,payload=b'',signals=tuple((i,0,8)for i in range(255))),
}.items():
    value=chunk(**args);(ROOT/name).write_bytes(bytes.fromhex(value['hex']))
(ROOT/'philips-prs1-reference.json').write_text(json.dumps({'generator':'Independent Python struct + bitwise KERMIT/MPEG2 zero-extended-byte CRC','vectors':vectors},indent=2)+'\n',encoding='utf-8')
print('7 independent PRS1 vectors and3 boundary files generated')
