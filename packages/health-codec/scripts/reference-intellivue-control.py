"""Independent stdlib struct/length encoder; synthetic values only,no SDK/hardware.
Field facts:Philips453564588011,August2015,47-60,67-73,332.
The functional context2 presentation prefix was checked against guide332.
"""
import struct,json
H=lambda n:struct.pack('>H',n)
I=lambda n:struct.pack('>I',n)
LI=lambda n:bytes([n]) if n<255 else b'\xff'+H(n)
ASN=lambda n:bytes([n]) if n<128 else b'\x81'+bytes([n]) if n<256 else b'\x82'+H(n)
def av(i,b):return H(i)+H(len(b))+b
def al(*v):return H(len(v))+H(sum(map(len,v)))+b''.join(v)
def apdu(ro,invoke,cmd,b):
 body=H(invoke)+H(cmd)+H(len(b))+b
 return H(0xe100)+H(2)+H(ro)+H(len(body))+body
PREFIX=bytes.fromhex('31 80 a0 80 80 01 01 00 00 a2 80 a0 03 00 00 01 a4 80 30 80 02 01 01 06 04 52 01 00 01 30 80 06 02 51 01 00 00 00 00 30 80 02 01 02 06 0c 2a 86 48 ce 14 02 01 00 00 00 01 01 30 80 06 0c 2a 86 48 ce 14 02 01 00 00 00 02 01 00 00 00 00 00 00 61 80 30 80 02 01 01 a0 80 60 80 a1 80 06 0c 2a 86 48 ce 14 02 01 00 00 00 03 01 00 00 be 80 28 80 06 0c 2a 86 48 ce 14 02 01 00 00 00 01 01 02 01 02 81')
SESSION=bytes.fromhex('05 08 13 01 00 16 01 02 80 00 14 02 00 02')
periods=[('realtime',0x80000000),('12s',0x40000000),('60s',0x20000000),('300s',0x10000000)]
objects=[('numerics',6),('waves',9),('alerts',54),('patient-demographics',42),('mds',33)]
v=[]
for k in range(256):
 name,bit=periods[k%4];ticks=[1,255,256,8000,26400,344000,0xffffffff][k%7];rx=300+(k*37)%1065;tx=300+(k*23)%1065
 extension=None if k%5==0 else {'numericPeriod':name,'waveforms':bool(k&1),'enumerations':bool(k&2),'dynamicModalities':bool(k&4)}
 bits=bit|(0x08000000 if k&1 else 0)|(0x04000000 if k&2 else 0)|(0x01000000 if k&4 else 0)
 packages=al(av(0xf001,I(bits)+al())) if extension else al()
 support=I(0x80000000)+I(ticks)+I(rx)+I(tx)+I(0xffffffff)+I(0x60000000)+packages
 info=I(0x80000000)+I(0x40000000)+I(0)+I(0x80000000)+I(0x20000000)+al()+al(av(1,support))
 tail=PREFIX+ASN(len(info))+info+bytes(16);body=SESSION+b'\xc1'+LI(len(tail))+tail;request=b'\x0d'+LI(len(body))+body
 offer={'profile':'philips-data-export-2015-08','minPollPeriodTicks125us':ticks,'receiveMtu':rx,'transmitMtu':tx}
 if extension:offer['extension']=extension
 invoke=[0,1,255,256,65534,65535][k%6];event=(k*0x1020304)&0xffffffff;now=(0xffffffff-event)&0xffffffff;managed=H(33)+H(0)+H(0)
 attrs=al(av(0xabcd,bytes([k,0,k^255])));payload=managed+attrs
 mds=apdu(1,invoke,1,managed+I(event)+H(3334)+H(len(payload))+payload)
 ack=apdu(2,invoke,1,managed+I(now)+H(3334)+H(0))
 extended=bool(k&1);object_name,object_code=objects[k%3 if extended else k%5];poll_number=(k*257)&65535;group=(k*127)&65535
 options={'kind':'extended' if extended else 'single','invokeId':invoke,'pollNumber':poll_number,'objectType':object_name,'attributeGroup':group}
 extra=[]
 if extended:
  options['activePeriodTicks125us']=event+1;extra.append(av(61758,I(event+1)))
  options['maximumObjects']=k+1;extra.append(av(61992,H(k+1)))
 pdata=H(poll_number)+H(1)+H(object_code)+H(group)+(al(*extra) if extended else b'')
 poll=apdu(1,invoke,7,managed+I(0)+H(61755 if extended else 3094)+H(len(pdata))+pdata)
 v.append({'offer':offer,'request':request.hex(),'mds':mds.hex(),'now':now,'ack':ack.hex(),'pollOptions':options,'poll':poll.hex()})
print(json.dumps({'sourcePresentationBytes':len(PREFIX),'vectors':v},separators=(',',':')))
