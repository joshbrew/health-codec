"""Independent struct/bit-packing vectors. Synthetic data only; no vendor libraries or hardware."""
import struct,json,pathlib
out=[]
def frame(identifier,kind,body,time=2000000000):return bytes([identifier])+struct.pack('<Q',time)+bytes([kind])+body
def packed(ref,rows,width):
 data=b''.join(int(v).to_bytes(width,'little',signed=True) for v in ref)
 if not rows:return data
 deltas=[];previous=ref[:]
 for row in rows:
  for i,v in enumerate(row):
   diff=(v-previous[i])&0xffffffff
   if diff>=2**31:diff-=2**32
   deltas.append(diff)
  previous=row[:]
 bits=max(1,max((abs(v).bit_length()+1 for v in deltas)))
 bits=min(bits,32);acc=0;offset=0
 for v in deltas:acc|=(v&((1<<bits)-1))<<offset;offset+=bits
 return data+bytes([bits,len(rows)])+acc.to_bytes((offset+7)//8,'little')
def case(name,id,kind,payload,expected,units):out.append({'id':name,'hex':frame(id,kind,payload).hex(),'expected':expected,'units':units})
case('official-gyro-int16',5,128,bytes.fromhex('eaff08000d000301df00'),[[-22,-23],[8,11],[13,16]],['deg/s']*3)
float_body=bytes.fromhex('0000803f000020410000a0411c010000a001000008cd ccec0d'.replace(' ',''))
decode_bits=lambda n:struct.unpack('<f',struct.pack('<I',n&0xffffffff))[0]
case('official-gyro-float-bits',5,129,float_body,[[decode_bits(0x3f800000),decode_bits(0x41200000)],[decode_bits(0x41200000),decode_bits(0x41a00000)],[decode_bits(0x41a00000),decode_bits(0x41a00000+0xfdeccccd)]],['deg/s']*3)
case('official-magnetometer-int16',6,128,bytes.fromhex('e2e6fa15490a06017f20fc'),[[-6430,-6431],[5626,5627],[2633,2635]],['Gauss']*3)
case('magnetometer-calibration',6,129,packed([-201,-687,-2452,0],[[-201,-688,-2449,3]],2),[[-.201,-.201],[-.687,-.688],[-2.452,-2.449],[0,3]],['Gauss']*3+['code'])
for name,id in [('skin-temperature',7),('pressure',11),('temperature',12)]:
 raw=struct.pack('<fff',-0.0,1.25,-32.5)
 case(name+'-raw',id,0,raw,[[-0.0,1.25,-32.5]],['bar' if id==11 else 'degC'])
 bits=[struct.unpack('<i',struct.pack('<f',x))[0] for x in [1.25,1.5,-2.5]]
 case(name+'-float-delta',id,128,packed([bits[0]],[[bits[1]],[bits[2]]],4),[[1.25,1.5,-2.5]],['bar' if id==11 else 'degC'])
for kind,n in [(7,16),(8,24),(10,20),(13,2)]:
 ref=list(range(n))+[-1];nextrow=[v+1 for v in ref];nextrow[-1]=3
 expected=[[i,i+1] for i in range(n)]+[[16777215,3]]
 case('ppg-layout-'+str(kind),1,128+kind,packed(ref,[nextrow],3),expected,['count']*n+['code'])
payload=b''.join(bytes([0xff,0xff,flag]) for flag in range(256))
case('ecg-contact-all-flags',0,1,payload,[[16383]*256,[f&1 for f in range(256)],[(f>>1)&3 for f in range(256)],[(f>>3)&3 for f in range(256)],[65535+(f<<16) for f in range(256)]],['uV']+['code']*4)
case('ecg-pacing-all-tags',0,2,payload,[[65535+((f&3)<<16) for f in range(256)],[(f>>2)&7 for f in range(256)],[(f>>5)&7 for f in range(256)],[65535+(f<<16) for f in range(256)]],['uV']+['code']*3)
case('ecg-two-native-fields',0,3,bytes.fromhex('000080ffff7fff'),[[-8388608],[8388607],[255]],['count','count','code'])
path=pathlib.Path(__file__).with_name('polar-extended.json')
path.write_text(json.dumps({'generator':'Python stdlib struct and arbitrary precision integer packing','cases':out},indent=2)+'\n',encoding='utf8')
print(len(out),'independent extended Polar vectors')
