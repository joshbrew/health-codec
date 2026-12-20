"""Independent synthetic DRI vectors using Python struct, no vendor code/data."""
import json
import struct
codes = [1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,23,24,29,32,35]
vectors=[]
for i in range(256):
    words=list(range(-32768+i*256,-32768+(i+1)*256))
    wave=struct.pack('<hHH',256,(i*257)|1,(65535-i))+struct.pack('<256h',*words)
    header=struct.pack('<HBBHIBBHh',40+len(wave),i,10,65535-i,0xffffffff-i,0,0,0xabcd,1)
    descriptors=struct.pack('<hB',0,codes[i%len(codes)])+struct.pack('<hB',0,255)*7
    record=bytearray(header+descriptors+wave)
    record[10]=(i-sum(record))%256
    checksum=sum(record)%256
    wire=bytearray([126])
    for b in record+bytes([checksum]):
        wire.extend([125,b^32] if b in (125,126) else [b])
    wire.append(126)
    vectors.append(dict(record=record.hex(),wire=wire.hex(),checksum=checksum,first=words[0],last=words[-1],type=codes[i%len(codes)]))
print(json.dumps(dict(vectors=vectors)))
