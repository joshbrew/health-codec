"""Independent stdlib reader based on TELEMED's pinned MATLAB CH0001 contract.
No MATLAB/GUI/DLL/vendor source is executed;all native words/samples are compared.
"""
import array,hashlib,json,struct,sys
from pathlib import Path
base=Path(sys.argv[1]);manifest=json.loads(Path(sys.argv[2]).read_text())
loader='Channel_Data_Viewer_MATLAB_1.0.1/Source codes/importCH_RFData2MATLAB.m'
assert hashlib.sha256((base/loader).read_bytes()).hexdigest()==manifest['files'][loader]['sha256']
rows=[]
names=['flag','sampling_period','BeamsPerFrame','SamplesPerChannel','ChannelsPerBeam','SampleBitCount','FrameSize','SubFramesNumber','SubBeamsNumber','SubFrameIndex','number_of_frames_to_record','aperture_size']
for relative,pin in manifest['recordings'].items():
 p=base/relative
 with p.open('rb')as stream:assert hashlib.file_digest(stream,'sha256').hexdigest()==pin['sha256']
 with p.open('rb')as f:
  assert f.read(6)==b'CH0001'
  native=dict(zip(names,struct.unpack('<12i',f.read(48))))
  def words(count):
   raw=f.read(count*4);assert len(raw)==count*4
   a=array.array('i');a.frombytes(raw)
   if sys.byteorder!='little':a.byteswap()
   return {'count':len(a),'first':list(a[:12]),'last':list(a[-12:]),'sha256':hashlib.sha256(raw).hexdigest()}
  n=native;b=n['BeamsPerFrame'];c=n['ChannelsPerBeam'];sub=n['SubFramesNumber'];sb=n['SubBeamsNumber']
  tables={'mask_of_active_channels':words(n['aperture_size']),'apertureRecords':words(b*5),'channelRecords':words(c*4),'pulseIndices':words(c*b*sub*sb*2)}
  if n['flag']==1:native['Start_Depth']=struct.unpack('<i',f.read(4))[0];tables['beamRecords']=words(b*sub*3)
  header_bytes=f.tell();f.seek(0);header_hash=hashlib.sha256(f.read(header_bytes)).hexdigest();frames=[]
  for index in range(n['number_of_frames_to_record']):
   raw=f.read(n['FrameSize']);assert len(raw)==n['FrameSize']
   a=array.array('h');a.frombytes(raw)
   if sys.byteorder!='little':a.byteswap()
   assert len(a)==b*c*n['SamplesPerChannel']
   frames.append({'index':index,'count':len(a),'first':list(a[:16]),'last':list(a[-16:]),'sum':sum(a),'min':min(a,default=None),'max':max(a,default=None),'sha256':hashlib.sha256(raw).hexdigest()})
  assert not f.read(1)
 rows.append({'path':relative,'native':native,'tables':tables,'headerBytes':header_bytes,'headerSha256':header_hash,'frames':frames})
print(json.dumps({'independentStdlibReader':True,'manufacturerLoaderExecuted':False,'loaderHashChecked':True,'recordings':rows}))
