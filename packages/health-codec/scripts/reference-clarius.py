"""DEV only:execute hash-checked public manufacturer NumPy readers against original synthetic files.
No Clarius SDK,probe connection,network,or manufacturer recording is loaded.
"""
import base64,contextlib,hashlib,importlib.util,io,json,struct,sys,tempfile
from pathlib import Path
import numpy as np
root=Path(sys.argv[1]);manifest=json.loads(Path(sys.argv[2]).read_text(encoding='utf8'))
path=root/'research/common/python/rdataread.py';assert hashlib.sha256(path.read_bytes()).hexdigest()==manifest['repositories']['research']['files']['common/python/rdataread.py']['localSha256'];assert sys.byteorder=='little'
spec=importlib.util.spec_from_file_location('clarius_reference',path);module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
vectors=[]
with tempfile.TemporaryDirectory(prefix='health-codec-clarius-reference-') as directory:
 for i in range(96):
  kind,width,reader=[('envelope',1,module.read_env),('rf',2,module.read_rf),('iq',4,module.read_iq)][i%3]
  frames=i%4;lines=1+i%7;samples=1+(i*11)%17;native_id=[0,1,2,4,5,0xfefefefe][i%6]
  raw=bytearray(struct.pack('<5I',native_id,frames,lines,samples,width));expected=[]
  for f in range(frames):
   timestamp=9007199254740993+f*(1 if i%2 else -1);raw.extend(struct.pack('<Q',timestamp));values=[]
   for j in range(lines*samples*(2 if width==4 else 1)):
    value=(i*331+f*17+j*7)&255 if width==1 else ((i*2003+f*31+j*127)&65535)-32768;values.append(value);raw.extend(struct.pack('<B' if width==1 else '<h',value))
   expected.append(dict(timestamp=str(timestamp),values=values))
  path=Path(directory)/('recording_'+str(i)+'.raw');path.write_bytes(raw)
  with contextlib.redirect_stdout(io.StringIO()):header,times,data=reader(str(path))
  assert [int(t) for t in times]==[int(v['timestamp']) for v in expected]
  for f in range(frames):assert data[:,:,f].reshape(-1).tolist()==expected[f]['values']
  vectors.append(dict(kind=kind,raw=base64.b64encode(raw).decode('ascii'),header=header,frames=expected))
print(json.dumps(dict(sourceCommit=manifest['repositories']['research']['commit'],numpyVersion=np.__version__,manufacturerReaderExecuted=True,hardwareSdkImported=False,vectors=vectors)))
