"""Independent Python stdlib-only ISMRMRD byte fixtures. Synthetic, no clinical data."""
import struct,json,base64,pathlib,ctypes
# Independently verify the two incompatible native alignment contracts.
class Wave(ctypes.LittleEndianStructure):
 _pack_=8
 _fields_=[('version',ctypes.c_uint16),('flags',ctypes.c_uint64),('measurement_uid',ctypes.c_uint32),('scan_counter',ctypes.c_uint32),('time_stamp',ctypes.c_uint32),('number_of_samples',ctypes.c_uint16),('channels',ctypes.c_uint16),('sample_time_us',ctypes.c_float),('waveform_id',ctypes.c_uint16)]
assert ctypes.sizeof(Wave)==40 and Wave.flags.offset==8 and Wave.waveform_id.offset==36
vectors=[]
formats={1:('H',[0,1,2,3,4,65535]),2:('h',[-32768,-1,0,1,2,32767]),3:('I',[0,1,2,3,4,4294967295]),4:('i',[-2147483648,-1,0,1,2,2147483647]),5:('f',[-1.5,0,1.5,2,3,4]),6:('d',[-1.5,0,1.5,2,3,4]),7:('f',list(range(12))),8:('d',list(range(12)))}
for endian in ('<','>'):
 def emit(kind,id,body,**details):vectors.append(dict(name=f'{kind}-{endian}-{len(vectors)}',kind=kind,id=id,little=endian=='<',wire=base64.b64encode(struct.pack(endian+'H',id)+body).decode(),**details))
 for dims in (0,2,3):
  h=bytearray(340)
  def put(at,fmt,*args):struct.pack_into(endian+fmt,h,at,*args)
  put(0,'H',1);put(2,'Q',(1<<63)|(1<<18));put(10,'3I',0x12345678,9,0xF1234567);put(22,'3I',11,22,33)
  put(34,'3H',3,8,2)
  for i in range(16):put(40+i*8,'Q',(1<<63)|i)
  put(168,'5H',1,0,1,2,dims);put(178,'f',2.5)
  for at,items in ((182,(10,20,30)),(194,(1,0,0)),(206,(0,1,0)),(218,(0,0,1)),(230,(4,5,6))):put(at,'3f',*items)
  put(242,'17H',*range(17));put(276,'8i',-2147483648,-1,0,1,2,3,4,2147483647);put(308,'8f',*range(8))
  traj=[i+0.25 for i in range(3*dims)];data=[float(i)-3 for i in range(12)]
  emit('acquisition',1008,h+struct.pack(endian+str(len(traj))+'f',*traj)+struct.pack(endian+'12f',*data),trajectory=traj,values=data)
 for code,(fmt,values) in formats.items():
  h=bytearray(198)
  def put(at,fmt,*args):struct.pack_into(endian+fmt,h,at,*args)
  attr='<ismrmrdMeta><meta><name>λ</name><value>raw</value></meta></ismrmrdMeta>'.encode()
  put(0,'2H',1,code);put(4,'Q',1<<63);put(12,'I',55);put(16,'3H',3,1,1);put(22,'3f',100,200,300);put(34,'H',2)
  for at,items in ((36,(10,20,30)),(48,(1,0,0)),(60,(0,1,0)),(72,(0,0,1)),(84,(4,5,6))):put(at,'3f',*items)
  put(96,'6H',1,2,3,4,5,6);put(108,'4I',101,11,22,33);put(124,'3H',5,6,7);put(130,'8i',*range(-4,4));put(162,'8f',*range(8));put(194,'I',len(attr))
  data=struct.pack(endian+str(len(values))+fmt,*values)
  emit('image',1022,h+struct.pack(endian+'Q',len(attr))+attr+data,datatype=code,values=values,attributes=base64.b64encode(attr).decode())
  for width in (4,8):
   for version in (0,1):
    emit('ndarray',1030,struct.pack(endian+'3H',code,version,2)+struct.pack(endian+('2I' if width==4 else '2Q'),2,3)+data,datatype=code,sizeTBytes=width,version=version,values=values)
 h=bytearray([0xA5]*40)
 def put(at,fmt,*args):struct.pack_into(endian+fmt,h,at,*args)
 put(0,'H',1);put(8,'Q',1<<63);put(16,'3I',99,77,0xF1234567);put(28,'2H',3,2);put(32,'f',2500);put(36,'H',1025)
 vals=[0,1,4294967295,4,5,6]
 emit('waveform',1026,h+struct.pack(endian+'6I',*vals),values=vals)
 for kind,id,txt in [('config-text',2,b'<config/>\0'),('header',3,b'<ismrmrdHeader xmlns="http://www.ismrm.org/ISMRMRD"/>'),('text',5,b'')]:emit(kind,id,struct.pack(endian+'I',len(txt))+txt,text=base64.b64encode(txt).decode())
 txt=b'../please-do-not-open.xml';emit('config-file',1,txt+bytes(1024-len(txt)),text=base64.b64encode(txt).decode())
 emit('close',4,b'')
pathlib.Path(__file__).with_name('ismrmrd-vectors.json').write_text(json.dumps(dict(vectors=vectors,oracle={'waveformBytes':ctypes.sizeof(Wave),'flagsOffset':Wave.flags.offset,'idOffset':Wave.waveform_id.offset}),indent=2)+'\n')
print(f'{len(vectors)} independent synthetic packets; native waveform layout independently verified')
