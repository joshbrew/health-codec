"""Development-only independent vectors from the pinned SDK's pure packet class.
Loads only uart_packet.py with two framing constants;never imports the SDK package,
serial,USB,NumPy or device constructors. Caller supplies the separately fetched source.
"""
import base64,binascii,hashlib,importlib.util,json,sys,types
from pathlib import Path
base=Path(sys.argv[1]);source=json.loads(Path(sys.argv[2]).read_text(encoding='utf8'))
path=base/'io/uart_packet.py'
assert hashlib.sha256(path.read_bytes()).hexdigest()==source['sdk']['files']['io/uart_packet.py']['localSha256']
pkg=types.ModuleType('health_codec_reference_sdk');pkg.__path__=[];sys.modules[pkg.__name__]=pkg
config=types.ModuleType(pkg.__name__+'.LIFUConfig');config.OW_START_BYTE=0xaa;config.OW_END_BYTE=0xdd;sys.modules[config.__name__]=config
spec=importlib.util.spec_from_file_location(pkg.__name__+'.uart_packet',path);module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
vectors=[]
for i in range(512):
 n=(i*811)%4097
 if i==0:n=4096
 if i==1:n=0
 payload=bytes((i+j*73)&255 for j in range(n));packet_id=(i*313)&65535
 packet_type=[0xe3,0xe4,0xef,0x99][i%4];command=(i*29)&255;address=i&255;reserved=(i*7+1)&255
 p=module.OWUartPacket(id=packet_id,packet_type=packet_type,command=command,addr=address,reserved=reserved,data=payload)
 raw=p.to_bytes();assert binascii.crc_hqx(raw[1:-3],0xffff)==int.from_bytes(raw[-3:-1],'big')
 vectors.append({'raw':base64.b64encode(raw).decode('ascii'),'id':packet_id,'packetType':packet_type,'command':command,'address':address,'reserved':reserved,'payloadSha256':hashlib.sha256(payload).hexdigest(),'payloadLength':len(payload)})
print(json.dumps({'sourceCommit':source['sdk']['commit'],'pureUpstreamPacketClassExecuted':True,'hardwareSdkImported':False,'vectors':vectors}))
