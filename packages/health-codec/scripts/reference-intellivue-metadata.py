"""Independent synthetic native alarm/metadata vectors. No SDK,device or patient capture."""
import base64,hashlib,json,random,struct
r=random.Random(453564588011+2)
h=lambda n:struct.pack('>H',n)
u=lambda n:struct.pack('>I',n)
def sized(n,b):return h(n)+h(len(b))+b
def items(a):return h(len(a))+h(sum(map(len,a)))+b''.join(a)
def text(units):return h(len(units)*2)+b''.join(map(h,units))
vectors=[]
for i in range(128):
 expected=[];entries=[]
 for choice in [513,516,65535]:
  source,code,typ,state,cls,ctx,handle=[r.randrange(65536) for _ in range(7)]
  instance,priority,flags=[r.randrange(65536) for _ in range(3)];text_id=r.randrange(2**32)
  units=[65+(i%26),0xe40d,0xd800,0]
  payload=h(instance)+u(text_id)+h(priority)+h(flags)
  if choice==516:payload+=text(units)
  if choice==65535:payload=bytes([i,255,128,0])
  entry=b''.join(map(h,[source,code,typ,state,cls,ctx,handle]))+sized(choice,payload)
  entries.append(entry);expected.append(dict(source=source,code=code,alertType=typ,alertState=state,objectClass=cls,contextId=ctx,handle=handle,choice=choice,instance=instance,priority=priority,flags=flags,textId=text_id,codeUnits=units,opaque=list(payload)))
 alarm_id=0x902 if i%2==0 else 0x904
 attrs=items([sized(alarm_id,items(entries)),sized(0x95c,text([0x41,0xd800,0])),sized(0x90c,h(0xfff6)),sized(0xf239,items([u(0xffffffff),u(i)]))])
 cmd=h(33)+h(0)+h(i)+attrs
 body=h(i)+h(3)+h(len(cmd))+cmd
 packet=h(0xe100)+h(2)+h(2)+h(len(body))+body
 vectors.append(dict(packet=base64.b64encode(packet).decode(),sha256=hashlib.sha256(packet).hexdigest(),invoke=i,alarmId=alarm_id,alarms=expected))
print(json.dumps(dict(vectors=vectors,synthetic=True,vendorCodeExecuted=False,physicalHardware=False)))
