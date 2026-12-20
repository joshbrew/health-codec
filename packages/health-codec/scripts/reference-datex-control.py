"""Independent synthetic request bytes using Python struct; no SDK/reference runtime."""
import hashlib,json,struct
def header(n,level,main):
    return struct.pack('<HBBHIBBHh',n,0,level,0,0,0,0,0,main)+struct.pack('<hB',0,0)+struct.pack('<hB',0,255)+bytes(18)
def framed(raw):
    checksum=sum(raw)%256
    wire=bytearray([126])
    for b in raw+bytes([checksum]):wire.extend([125,b^32] if b in (125,126) else [b])
    wire.append(126)
    return wire
digest=hashlib.sha256();vectors=[];total=0;checksums=set()
for i in range(65536):
    level=i%256;record_type=1+i%4;interval=i-32768;mask=(i*0x01020304)%0x100000000
    raw=header(49,level,0)+struct.pack('<BhIH',record_type,interval,mask,0);wire=framed(raw)
    digest.update(raw);digest.update(wire);total+=len(raw)+len(wire);checksums.add(sum(raw)%256)
    if i%257==0:vectors.append(dict(kind='physiology',level=level,recordType=record_type,interval=interval,mask=mask,record=raw.hex(),serial=wire.hex()))
for level in range(256):
    for request_type in range(3):
        for count in range(9):
            ids=[(k*31+level)%255 for k in range(count)]
            slots=bytes(ids+([255]+[0]*(7-count) if count<8 else []))
            raw=header(72,level,1)+struct.pack('<hh',request_type,0)+slots+bytes(20);wire=framed(raw)
            digest.update(raw);digest.update(wire);total+=len(raw)+len(wire);checksums.add(sum(raw)%256)
            if level%17==0 and count in (0,8):vectors.append(dict(kind='waveform',level=level,requestType=request_type,ids=ids,record=raw.hex(),serial=wire.hex()))
print(json.dumps(dict(physiologyRequests=65536,waveformRequests=6912,distinctChecksums=len(checksums),recordAndWireBytes=total,sha256=digest.hexdigest(),vectors=vectors)))
