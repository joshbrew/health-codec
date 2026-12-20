import struct,json
from pathlib import Path
def response(cmd,payload,counter=254):
    return list(bytes([0x58,len(payload)+6,0,0,cmd,counter])+payload)
sensor=struct.pack('<BBIBB60s32sdddIQIII',31,0x7e,0xfedcba98,1,0,'Force α'.encode(),'N'.encode(),0.125,-123.5,456.25,1000,0xfedcba9876543210,10000,1000,0x00000002)
status=struct.pack('<BBBBHBBHBB',0,0xa5,1,2,0x3456,3,4,0x789a,91,2)
info=struct.pack('<16s16s32sHHBBBBHBBH6sI64s',b'GDX-EKG',b'fixture-serial',b'Go Direct Fixture',0x1234,2025,12,31,1,2,0x3456,3,4,0x789a,bytes([6,5,4,3,2,1]),0x76543210,b'Verified synthetic metadata')
vectors=[]
for typ in [6,7,8,9,10,11]:
    channels=[0,3] if typ==6 else [0,31] if typ==7 else [31]
    rows=3
    if typ in [6,7]:
        mask=sum(1<<c for c in channels)
        prefix=struct.pack('<HBB',mask,rows,0xa6) if typ==6 else struct.pack('<IBB',mask,rows,0xb7)
    else: prefix=bytes([0xc8,31,rows])
    values=[-2147483648,0,2147483647] if typ in [9,11] else [-1.25,-0.0,123.5]
    data=b''.join(struct.pack('<i' if typ in [9,11] else '<f',values[r] if len(channels)==1 else values[r]+c) for r in range(rows) for c in range(len(channels)))
    packet=bytes([0x20,5+len(prefix)+len(data),0xd9,0xea,typ])+prefix+data
    vectors.append(dict(type=typ,channels=channels,raw=list(packet),values=[[values[r] if len(channels)==1 else values[r]+c for r in range(rows)]for c in range(len(channels))]))
commands={'getStatus':[0x10],'startMeasurements':[0x18,255,1,1,0,0,128]+[0]*8,'stopMeasurements':[0x19,255,0,255,255,255,255],'initialize':[0x1a,0xa5]+[n for pair in zip(range(0x4a,0x40,-1),range(6,16)) for n in pair][:-1],'setPeriod':[0x1b,255,0,0x78,0x56,0x34,0x12,0,0,0,0],'getSensorInfo':[0x50,31],'getAvailableSensors':[0x51],'disconnect':[0x54],'getInfo':[0x55],'getDefaultSensors':[0x56]}
# INIT ends with 0x41;the first command byte and alternating handshake bytes are factual protocol constants.
commands['initialize']=[0x1a,0xa5,0x4a,6,0x49,7,0x48,8,0x47,9,0x46,10,0x45,11,0x44,12,0x43,13,0x42,14,0x41]
request_vectors={}
for k,data in commands.items():
    packet=[0x58,len(data)+4,254,0]+data;packet[3]=sum(packet)%256;request_vectors[k]=packet
result=dict(provenance='Independent Python standard-library struct vectors from source-defined field layouts;no vendor runtime',measurements=vectors,requests=request_vectors,replies={'getSensorInfo':response(0x50,sensor),'getStatus':response(0x10,status),'getInfo':response(0x55,info),'getAvailableSensors':response(0x51,struct.pack('<I',0x80000001)),'getDefaultSensors':response(0x56,struct.pack('<I',1))},maxPeriodUs=str(0xfedcba9876543210))
Path(__file__).with_suffix('.json').write_text(json.dumps(result,indent=2)+'\n')
