"""Independent stdlib RF reference; never imports or executes manufacturer code.
Native signed16 storage follows the pinned writer/MATLAB reader even when the
sample_size descriptor is32. Preserve unsigned row times without guessing units.
Partial final records are described as errors, never repaired or returned.
"""
import array,hashlib,json,struct,sys
from pathlib import Path
base=Path(sys.argv[1]); manifest_path=Path(sys.argv[2]);manifest=json.loads(manifest_path.read_text())
base_manifest=manifest_path.parent/manifest['baseManifest']
assert hashlib.sha256(base_manifest.read_bytes()).hexdigest()==manifest['baseManifestSha256']
pins=json.loads(base_manifest.read_text())
for relative,pin in pins['files'].items():
 assert hashlib.sha256((base/relative).read_bytes()).hexdigest()==pin['sha256']
names=['tx_frequency','frame_rate_x100','Length_of_RF_row','Number_of_RF_rows','Sampling_period_ns','sample_size','start_depth']
recordings=[]
for relative,pin in manifest['recordings'].items():
 p=base/relative
 with p.open('rb')as f:assert hashlib.file_digest(f,'sha256').hexdigest()==pin['sha256']
 fmt=pin['format'];tagged=fmt!='untagged-rf';timed=fmt in ['RF0003','RF0004'];frames=[];error=None
 with p.open('rb')as f:
  if tagged:assert f.read(6).decode()==fmt
  while f.tell()<pin['bytes']:
   offset=f.tell();fixed=44 if tagged else 28;raw=f.read(fixed)
   if len(raw)!=fixed:error={'code':'truncated','offset':offset,'remainingBytes':pin['bytes']-offset};break
   words=struct.unpack('<'+('11i'if tagged else'7i'),raw)
   native=dict(zip((['number_of_frames','header_size','frame_size','source_ID']if tagged else[])+names,words))
   rows=native['Number_of_RF_rows'];samples=native['Length_of_RF_row'];planes=2 if tagged and fmt!='RF0001'and native['source_ID']==4 else 1
   assert rows>=0 and samples>=0 and native['sample_size']in[16,32]
   header_bytes=fixed+rows*(16 if timed else 12);payload_bytes=rows*samples*planes*2
   if tagged:assert native['header_size']==header_bytes and native['frame_size']==payload_bytes
   if offset+header_bytes+payload_bytes>pin['bytes']:
    error={'code':'truncated','offset':offset,'remainingBytes':pin['bytes']-offset,'expectedRecordBytes':header_bytes+payload_bytes,'native':native};break
   header=raw+f.read(header_bytes-fixed);payload=f.read(payload_bytes)
   values=array.array('h');values.frombytes(payload)
   if sys.byteorder!='little':values.byteswap()
   frames.append({'index':len(frames),'offset':offset,'native':native,'planes':planes,'headerBytes':header_bytes,'payloadBytes':payload_bytes,'headerSha256':hashlib.sha256(header).hexdigest(),'payloadSha256':hashlib.sha256(payload).hexdigest(),'first':list(values[:16]),'last':list(values[-16:]),'sum':sum(values),'min':min(values,default=None),'max':max(values,default=None),'count':len(values)})
 recordings.append({'path':relative,'format':fmt,'bytes':pin['bytes'],'frames':frames,'error':error})
print(json.dumps({'independentStdlibReader':True,'vendorCodeExecuted':False,'sourceHashesChecked':True,'recordings':recordings}))
