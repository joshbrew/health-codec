"""Independent loopback ESPHome protocol peer;test Noise comes from noiseprotocol,not health-codec."""
import socket,struct,sys,json,time,base64
from noise.connection import NoiseConnection
config=json.loads(sys.argv[1]);scenario=config.get('scenario','happy');encrypted=config.get('mode','noise')=='noise';key=bytes(range(1,33));name='fixture';mac='aa:bb:cc:dd:ee:ff'
state_calls=0
def varint(n):
    out=bytearray()
    while n>127:out.append((n&127)|128);n>>=7
    out.append(n);return bytes(out)
def text(field,value):
    data=value.encode() if isinstance(value,str) else value
    return varint(field*8+2)+varint(len(data))+data
def uint(field,value):return varint(field*8)+varint(value)
def exact(sock,n):
    out=b''
    while len(out)<n:
        data=sock.recv(n-len(out))
        if not data:raise EOFError()
        out+=data
    return out
def vread(sock):
    n=0
    for i in range(3):
        b=exact(sock,1)[0];n|=(b&127)<<(7*i)
        if not b&128:return n
    raise ValueError('varint')
def envelope(payload):return b'\x01'+len(payload).to_bytes(2,'big')+payload
server=socket.socket();server.bind(('127.0.0.1',0));server.listen(1);server.settimeout(10)
print(json.dumps({'port':server.getsockname()[1]}),flush=True)
try:
    sock,_=server.accept();sock.settimeout(10)
    with sock:
        if scenario=='startup-delay':time.sleep(.3)
        noise=None
        if encrypted:
            if exact(sock,3)!=b'\x01\x00\x00':raise ValueError('hello')
            if scenario=='plaintext-downgrade':sock.sendall(b'\x00\x00\x08');raise EOFError()
            if scenario=='huge-hello':sock.sendall(b'\x01\x00\x81');time.sleep(.3);raise EOFError()
            initial_name='spoof' if scenario=='name-mismatch' else name
            initial_mac='11:22:33:44:55:66' if scenario=='mac-mismatch' else mac
            hello=b'\x01'+initial_name.encode()+b'\0'+initial_mac.encode()+b'\0'
            if scenario=='missing-mac':hello=b'\x01fixture\0'
            sock.sendall(envelope(hello))
            if exact(sock,1)!=b'\x01':raise ValueError('marker')
            data=exact(sock,int.from_bytes(exact(sock,2),'big'))
            noise=NoiseConnection.from_name(b'Noise_NNpsk0_25519_ChaChaPoly_SHA256');noise.set_as_responder();noise.set_psks(bytes(range(2,34)) if scenario=='wrong-key' else key);noise.set_prologue(b'NoiseAPIInit\0\0');noise.start_handshake()
            try:noise.read_message(data[1:])
            except Exception:
                sock.sendall(envelope(b'\x01Handshake MAC failure'));raise EOFError()
            response=bytes(noise.write_message())
            if scenario=='tamper-handshake':response=response[:-1]+bytes([response[-1]^1])
            sock.sendall(envelope(b'\0'+response))
        def read():
            marker=exact(sock,1)[0]
            if encrypted:
                if marker!=1:raise ValueError('marker')
                data=bytes(noise.decrypt(exact(sock,int.from_bytes(exact(sock,2),'big'))));typ,length=struct.unpack('>HH',data[:4]);return typ,data[4:4+length]
            if marker!=0:raise ValueError('marker')
            length=vread(sock);typ=vread(sock);return typ,exact(sock,length)
        def wire(typ,payload):
            if encrypted:return envelope(bytes(noise.encrypt(struct.pack('>HH',typ,len(payload))+payload)))
            return b'\0'+varint(len(payload))+varint(typ)+payload
        def send(typ,payload):sock.sendall(wire(typ,payload))
        typ,data=read()
        if typ!=1:raise ValueError('native hello')
        send(2,uint(1,2 if scenario=='bad-major' else 1)+uint(2,19)+text(3,'ESPHome fixture')+text(4,name))
        if scenario=='early-time':send(36,b'')
        if scenario=='early-overflow':
            for _ in range(17):send(65535,b'\x00')
        typ,data=read()
        if typ!=9:raise ValueError('device info')
        send(10,text(2,name)+text(3,mac)+text(4,'2026.10.1')+text(6,'test peer'))
        while True:
            typ,data=read()
            if str(typ) in config.get('responses',{}):
                for row in config['responses'][str(typ)]:send(row['type'],base64.b64decode(row['wire']))
            elif typ==11:
                if scenario=='discovery-delay':time.sleep(.3)
                for row in config.get('catalog',[]):send(row['type'],base64.b64decode(row['wire']))
                if scenario=='early-state':
                    for row in config.get('states',[]):send(row['type'],base64.b64decode(row['wire']))
                if scenario!='missing-done':send(19,b'')
            elif typ==7:send(8,b'')
            elif typ==20:
                if 'states' in config:
                    state_calls+=1
                    rows=(config.get('statesNext',config['states']) if state_calls>1 else config['states'])*(16 if scenario=='selected-flood' else 1)
                    for row in rows:send(row['type'],base64.b64decode(row['wire']))
                    continue
                payload=b'\x0d'+struct.pack('<I',0x89abcdef)+b'\x15'+struct.pack('<f',1.25)
                if scenario=='peer-ping':send(7,b'');assert read()[0]==8
                if scenario=='client-direction':send(1,b'');continue
                if scenario=='peer-disconnect':send(5,b'');assert read()[0]==6;break
                if scenario=='unknown':send(65535,b'\x00\xff');continue
                if scenario=='flood':
                    for _ in range(256):send(25,payload)
                    continue
                packet=wire(25,payload)
                if scenario=='frame-delay':sock.sendall(packet[:1]);time.sleep(.3);sock.sendall(packet[1:]);continue
                if scenario=='truncated':sock.sendall(packet[:4]);break
                if scenario=='tamper-data':packet=packet[:-1]+bytes([packet[-1]^1])
                sock.sendall(packet)
                if scenario=='replay':sock.sendall(packet)
            elif typ==28:send(29,uint(1,6)+text(3,bytes([255])*65509 if scenario=='large-log' else b'\xff\0log'))
            elif typ==45:
                for row in config.get('camera',[]):send(row['type'],base64.b64decode(row['wire']))
            elif typ==5:send(6,b'');break
            elif typ==8:pass
except (EOFError,ConnectionError,TimeoutError,BrokenPipeError,OSError):pass
finally:server.close()
