"""Independent stdlib-only binary fixtures, synthetic, no patient data or JS encoder reuse."""
import base64,json,struct,pathlib
out=[]
types={2:('B',8,1,[1,2,3,4,5,6,7,8]),4:('h',16,1,[-2,-1,0,1,2,3,4,5]),8:('i',32,1,[-200000,0,1,2,3,4,5,6]),16:('f',32,1,[-1.5,0,1.5,2,3,4,5,6]),32:('f',64,2,list(range(16))),64:('d',64,1,[-1.5,0,1.5,2,3,4,5,6]),128:('B',24,3,list(range(24))),256:('b',8,1,[-8,-7,-6,-5,-4,-3,-2,-1]),512:('H',16,1,[0,1,2,3,4,5,6,65535]),768:('I',32,1,[0,1,2,3,4,5,6,4294967295]),1024:('q',64,1,[-9223372036854775808,-9007199254740993,0,1,2,3,4,9223372036854775807]),1280:('Q',64,1,[0,1,2,3,4,5,9007199254740993,18446744073709551615]),1536:('opaque',128,1,[]),1792:('d',128,2,list(range(16))),2048:('opaque',256,2,[]),2304:('B',32,4,list(range(32)))}
for version in (1,2):
 for endian in ('<','>'):
  for code,(fmt,bits,components,values) in types.items():
   size=348 if version==1 else 540
   header=bytearray(size+4+32)
   def put(offset,fmt,*v):struct.pack_into(endian+fmt,header,offset,*v)
   put(0,'i',size)
   if version==1:
    header[344:348]=b'n+1\0';put(40,'8h',4,2,2,1,2,1,1,1);put(70,'2h',code,bits)
    put(76,'8f',-1,2,3,4,2.5,1,1,1);put(108,'f',len(header));put(112,'2f',2,10)
    put(56,'3f',1,2,3);put(68,'h',1001);put(74,'h',0);put(120,'h',0);header[122]=1;header[123]=10
    put(124,'4f',100,-100,0.25,5);header[148:157]=b'synthetic';put(252,'2h',1,2)
    put(256,'6f',0,0,0,10,20,30)
    for i,row in enumerate(((2,0,0,40),(0,3,0,50),(0,0,4,60))):put(280+i*16,'4f',*row)
    header[328:332]=b'test';header[39]=57
   else:
    header[4:12]=b'n+2\0\r\n\x1a\n';put(12,'2h',code,bits);put(16,'8q',4,2,2,1,2,1,1,1)
    put(80,'3d',1,2,3);put(104,'8d',-1,2,3,4,2.5,1,1,1);put(168,'q',len(header));put(176,'6d',2,10,100,-100,0.25,5)
    put(224,'2q',0,0);header[240:249]=b'synthetic';put(344,'2i',1,2);put(352,'6d',0,0,0,10,20,30)
    for i,row in enumerate(((2,0,0,40),(0,3,0,50),(0,0,4,60))):put(400+i*32,'4d',*row)
    put(496,'3i',1,10,1001);header[508:512]=b'test';header[524]=57
   header[size]=1;put(size+4,'2i',16,6);header[size+12:size+20]=b'fixture!';put(size+20,'2i',16,1234);header[size+28:size+36]=b'opaque!!'
   pixels=bytes(range(8*bits//8)) if fmt=='opaque' else struct.pack(endian+str(len(values))+fmt,*values)
   out.append(dict(id=f'n{version}-{endian}-{code}',version=version,little=endian=='<',datatype=code,count=8,components=components,values=[str(v) for v in values] if code in (1024,1280) else values,header=base64.b64encode(header).decode(),pixels=base64.b64encode(pixels).decode()))
pathlib.Path(__file__).with_name('nifti-vectors.json').write_text(json.dumps(out,indent=2)+'\n')
print(f'{len(out)} independent synthetic fixtures')
