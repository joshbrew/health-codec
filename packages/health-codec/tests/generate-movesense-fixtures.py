"""Independent numeric GET vectors from official resource YAML; no BLE/native SDK is opened.
Usage: python generate-movesense-fixtures.py REFERENCE_ROOT --yaml-tools PATH
PyYAML is a development-only dependency. The vendor reference stays outside this package.
"""
import argparse, pathlib, sys, struct, json
parser=argparse.ArgumentParser();parser.add_argument('reference');parser.add_argument('--yaml-tools');args=parser.parse_args()
if args.yaml_tools:sys.path.insert(0,args.yaml_tools)
import yaml
base=pathlib.Path(args.reference)/'MovesenseCoreLib/resources/movesense-api'
specs=[('ecgInfo','meas/ecg.yaml','ECGInfo'),('accelerometerInfo','meas/acc.yaml','AccInfo'),('accelerometerConfig','meas/acc.yaml','AccConfig'),('gyroscopeInfo','meas/gyro.yaml','GyroInfo'),('gyroscopeConfig','meas/gyro.yaml','GyroConfig'),('magnetometerInfo','meas/magn.yaml','MagnInfo'),('magnetometerConfig','meas/magn.yaml','MagnConfig'),('imuInfo','meas/imu.yaml','IMUInfo'),('imuConfig','meas/imu.yaml','IMUConfig'),('heartRateInfo','meas/hr.yaml','HRInfo'),('temperatureInfo','meas/temp.yaml','TempInfo'),('detailedTime','time.yaml','DetailedTime'),('logEntries','mem/logbook.yaml','LogEntries')]
formats={'uint8':'B','int8':'b','uint16':'H','int16':'h','uint32':'I','int32':'i','uint64':'Q','int64':'q','float':'f','double':'d'}
def encode(schema,definitions,seed=1):
 if '$ref' in schema:return encode(definitions[schema['$ref'].split('/')[-1]],definitions,seed)
 if 'properties' in schema:
  wire=b'';obj={}
  for i,(name,child) in enumerate(schema['properties'].items()):
   b,v=encode(child,definitions,seed+i);wire+=b;obj[name]=v
  return wire,obj
 if schema.get('type')=='array':
  values=[encode(schema['items'],definitions,seed+i) for i in range(2)]
  return b'\x02'+b''.join(v[0] for v in values),[v[1] for v in values]
 f=schema['format'];value=2**60+seed if f in ('uint64','int64') else seed+.5 if f in ('float','double') else seed*3
 return struct.pack('<'+formats[f],value),str(value)+'n' if f in ('uint64','int64') else value
vectors=[]
for name,file,key in specs:
 document=yaml.safe_load((base/file).read_text());wire,value=encode(document['definitions'][key],document['definitions'])
 vectors.append(dict(name=name,file=file,definition=key,hex=wire.hex(),expected=value))
for name,f,value in [('loggerState','B',3),('utcTime','q',-12345678901234567)]:
 vectors.append(dict(name=name,hex=struct.pack('<'+f,value).hex(),expected=str(value)+'n' if f=='q' else value))
out=pathlib.Path(__file__).parent/'fixtures/movesense-get.json'
out.write_text(json.dumps(dict(source='Independent Python struct encoder driven by official schema property order,including optional fields for audited layout',commit='87254d2a34b9e3569817e9218fb1a059c9c7b3e2',vectors=vectors),indent=2)+'\n')
print(json.dumps(dict(nativeGetVectors=len(vectors),hardwareOpened=False)))

