import ast,json,struct,pathlib,sys,hashlib
root=pathlib.Path('.temp/pupil-reference');out=pathlib.Path('packages/health-codec/tests/fixtures/neon');sys.path.insert(0,str((root/'python').resolve()))
import google.protobuf,google.protobuf.descriptor_pool,google.protobuf.message_factory
source=root/'pl-neon-recording/src/pupil_labs/neon_recording/timeseries/imu/imu_pb2.py';tree=ast.parse(source.read_text());serialized=next(ast.literal_eval(n.args[0]) for n in ast.walk(tree) if isinstance(n,ast.Call) and isinstance(n.func,ast.Attribute) and n.func.attr=='AddSerializedFile')
pool=google.protobuf.descriptor_pool.DescriptorPool();pool.AddSerializedFile(serialized);cls=google.protobuf.message_factory.GetMessageClass(pool.FindMessageTypeByName('imuproto.ImuPacket'))
imu=cls(tsNs=1800000000000000123);imu.accelData.x=1.25;imu.accelData.y=-2.5;imu.accelData.z=3.75;imu.accelData.reserved=-1;imu.gyroData.x=4.5;imu.gyroData.y=5.5;imu.gyroData.z=6.5;imu.rotVecData.w=1;imu.rotVecData.x=.25;imu.rotVecData.y=.5;imu.rotVecData.z=.75
raw=imu.SerializeToString(deterministic=True);check=cls.FromString(raw);assert check.tsNs==1800000000000000123
(out/'imu.pb').write_bytes(raw);(out/'imu-fields.json').write_text(json.dumps({'generator':'Google protobuf '+google.protobuf.__version__,'rootFields':[{'name':f.name,'number':f.number,'type':f.type} for f in cls.DESCRIPTOR.fields],'tsNs':str(check.tsNs),'sha256':hashlib.sha256(raw).hexdigest()},indent=2)+'\n')
gazeTree=ast.parse((root/'pl-realtime-api/src/pupil_labs/realtime_api/streaming/gaze.py').read_text());vectors=[]
for c in gazeTree.body:
 if not isinstance(c,ast.ClassDef) or c.name not in ['GazeData','DualMonocularGazeData','EyestateGazeData','EyestateEyelidGazeData','EyestateEyelidDualMonoGazeData','BinoAndDualMonoGazeData']:continue
 fmt=next(ast.literal_eval(n.args[0]) for n in ast.walk(c) if isinstance(n,ast.Call) and isinstance(n.func,ast.Attribute) and n.func.attr=='unpack')
 values=[i+.25 for i in range(fmt.count('f'))];args=[*values[:2],255,*values[2:]];data=struct.pack(fmt,*args);fields=[n.target.id for n in c.body if isinstance(n,ast.AnnAssign) and isinstance(n.target,ast.Name) and n.target.id!='timestamp_unix_seconds'];expected=dict(zip(fields,args)) if c.name!='DualMonocularGazeData' else {'left':{'x':values[0],'y':values[1]},'right':{'x':values[2],'y':values[3]},'worn':255}
 expected['worn']=True;vectors.append({'class':c.name,'format':fmt,'length':len(data),'hex':data.hex(),'expected':expected})
(out/'gaze.json').write_text(json.dumps(vectors,indent=2)+'\n')
events=[]
for event in range(6):
 fmt='!iqqffffffffff' if event<2 else '!iq' if event<4 else '!iqq' if event==4 else '!i';args=[event]+([1800000000000000123,1800000000000000999] if event<2 or event==4 else [1800000000000000123] if event<4 else [])+([i+.5 for i in range(10)] if event<2 else []);events.append({'type':event,'length':struct.calcsize(fmt),'hex':struct.pack(fmt,*args).hex()})
(out/'events.json').write_text(json.dumps(events,indent=2)+'\n')
from fractions import Fraction
from pathlib import Path
import json,random
r=random.Random(47);vectors=[]
for i in range(128):
 era=i%2;seconds=r.randrange(2**32);fraction=r.randrange(2**32);rate=r.choice([90000,200,44100,48000,1000000000]);base=r.randrange(2**32);delta=r.randrange(-1000000,1000000);packet=(base+delta)%2**32
 n=(Fraction(seconds+era*2**32-2208988800)+Fraction(fraction,2**32)+Fraction(delta,rate))*1000000000
 vectors.append({'era':era,'ntpSeconds':seconds,'ntpFraction':fraction,'rate':rate,'base':base,'packet':packet,'expectedNs':str(n.numerator//n.denominator)})
(out/'clocks.json').write_text(json.dumps(vectors,indent=2)+'\n')

manifest={'synthetic':True,'noVendorRecordings':True,'gazeLayouts':'AST-extracted published struct formats and native field order','imuDescriptorSha256':hashlib.sha256(serialized).hexdigest(),'protobufVersion':google.protobuf.__version__,'files':[{'file':p.name,'sha256':hashlib.sha256(p.read_bytes()).hexdigest()} for p in sorted(out.iterdir()) if p.suffix in ['.pb','.json'] and p.name!='manifest.json']};(out/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n');print(json.dumps({'gazeFormats':len(json.loads((out/'gaze.json').read_text())),'eyeEvents':len(events),'imuBytes':len(raw),'protobuf':google.protobuf.__version__}))
