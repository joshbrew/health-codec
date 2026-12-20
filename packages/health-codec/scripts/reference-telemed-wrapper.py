"""Independent stdlib PE export inspection of hash-pinned reference DLLs.
No ctypes,Windows API,COM,SDK or DLL code is loaded/executed.
"""
import hashlib,json,struct,sys
from pathlib import Path
base=Path(sys.argv[1]);manifest=json.loads(Path(sys.argv[2]).read_text());rows=[]
for artifact in manifest['knownArtifacts']:
 data=(base/artifact['path']).read_bytes();assert hashlib.sha256(data).hexdigest()==artifact['sha256']
 nt=struct.unpack_from('<I',data,60)[0];assert data[:2]==b'MZ'and data[nt:nt+4]==b'PE\0\0'
 machine,nsections=struct.unpack_from('<HH',data,nt+4);optional=nt+24;optional_size=struct.unpack_from('<H',data,nt+20)[0]
 magic=struct.unpack_from('<H',data,optional)[0];assert magic in[0x10b,0x20b]
 sections=[struct.unpack_from('<IIII',data,optional+optional_size+i*40+8)for i in range(nsections)]
 def offset(rva):
  for virtual_size,virtual_address,raw_size,raw_offset in sections:
   if virtual_address<=rva<virtual_address+raw_size:return raw_offset+rva-virtual_address
  raise AssertionError('Unmapped RVA')
 export_rva=struct.unpack_from('<I',data,optional+(112 if magic==0x20b else 96))[0]
 export=offset(export_rva);nfuncs,nnames,func_rva,name_rva,ord_rva=struct.unpack_from('<IIIII',data,export+20)
 names=[]
 for i in range(nnames):
  rva=struct.unpack_from('<I',data,offset(name_rva)+4*i)[0];at=offset(rva);name=data[at:data.index(b'\0',at)].decode('ascii');ordinal=struct.unpack_from('<H',data,offset(ord_rva)+2*i)[0]
  assert ordinal<nfuncs and struct.unpack_from('<I',data,offset(func_rva)+4*ordinal)[0]
  names.append(name)
 assert sorted(names)==manifest['expectedExports']
 rows.append({'id':artifact['id'],'sha256':artifact['sha256'],'bytes':len(data),'machine':machine,'peFormat':'PE32+'if magic==0x20b else'PE32','exportNames':sorted(names)})
print(json.dumps({'independentStdlibPeReader':True,'libraryLoaded':False,'artifacts':rows}))
