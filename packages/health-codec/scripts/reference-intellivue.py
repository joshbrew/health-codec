"""Independent synthetic stdlib decimal/packet vectors;no vendor code or patient captures."""
import base64,decimal,hashlib,json,random,struct
rng=random.Random(453564588011)
words=[(e<<24)|m for e in range(256) for m in [0,1,0xffffff,0x7ffffd,0x800003,0x7fffff,0x800000,0x7ffffe,0x800002,0x800001]]
words += [rng.randrange(2**32) for _ in range(512)]
def number(w):
 e=struct.unpack('b',bytes([w>>24]))[0];m=w&0xffffff
 signed=m-(1<<24) if m&(1<<23) else m
 kind={0x7fffff:'nan',0x800000:'nres',0x7ffffe:'positive-infinity',0x800002:'negative-infinity',0x800001:'reserved'}.get(m,'finite')
 with decimal.localcontext() as ctx:
  ctx.prec=64
  v=float(decimal.Decimal(signed)*(decimal.Decimal(10)**e)) if kind=='finite' else None
 return {'word':w,'exponent':e,'mantissa':signed,'kind':kind,'value':v}
def h(n):return struct.pack('>H',n)
def counted(parts):return h(len(parts))+h(sum(map(len,parts)))+b''.join(parts)
def attr(i,v):return h(i)+h(len(v))+v
nu=struct.pack('>HHHI',0x4182,0xa003,0xaa0,0x00800000)
wave=struct.pack('>HHH',0x102,0x400,4)+bytes([255,0,128,1])
attributes=counted([attr(2384,nu),attr(2379,counted([nu,struct.pack('>HHHI',1,0,2,0x7f000001)])),attr(2414,wave),attr(2413,struct.pack('>HBBH',2,16,12,0x1000)),attr(0xffef,bytes([7,6,5]))])
observed=h(65535)+attributes
contexts=counted([h(123)+counted([observed])])
poll=struct.pack('>HHI',6,65534,0xffffffff)+b'\xff'*8+struct.pack('>HHH',1,6,0x803)+contexts
cmd=struct.pack('>HHHHH',33,0,0,61755,len(poll))+poll
body=struct.pack('>HHH',9,7,len(cmd))+cmd
packet=struct.pack('>HHHH',0xe100,2,2,len(body))+body
print(json.dumps({'vectors':[number(w) for w in words],'packet':base64.b64encode(packet).decode(),'packetSha256':hashlib.sha256(packet).hexdigest(),'packetBytes':len(packet),'synthetic':True,'vendorCodeExecuted':False,'physicalHardware':False}))
