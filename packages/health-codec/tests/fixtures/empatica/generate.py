import sys, pathlib, json, hashlib
sys.path.insert(0,str(pathlib.Path('.temp/empatica-reference/python').resolve()))
import avro.schema, avro.datafile, avro.io
out=pathlib.Path('packages/health-codec/tests/fixtures/empatica')
series={'type':'record','name':'Series','fields':[{'name':'timestampStart','type':'long'},{'name':'samplingFrequency','type':'float'},{'name':'values','type':{'type':'array','items':'float'}}]}
imu={'type':'record','name':'Imu','fields':[{'name':'timestampStart','type':'long'},{'name':'samplingFrequency','type':'float'},{'name':'imuParams','type':{'type':'record','name':'ImuParams','fields':[{'name':k,'type':'int'} for k in ['physicalMin','physicalMax','digitalMin','digitalMax']]}},*[{'name':k,'type':{'type':'array','items':'int'}} for k in 'xyz']]}
schema={'type':'record','name':'SyntheticEmbracePlus','namespace':'health_codec.fixture','fields':[{'name':'fixtureNote','type':'string'},{'name':'schemaVersion','type':'int'},{'name':'rawData','type':{'type':'record','name':'RawData','fields':[{'name':'bvp','type':series},{'name':'eda','type':'Series'},{'name':'temperature','type':'Series'},{'name':'accelerometer','type':imu},{'name':'gyroscope','type':['null','Imu']},{'name':'steps','type':{'type':'record','name':'Steps','fields':[{'name':'timestampStart','type':'long'},{'name':'samplingFrequency','type':'float'},{'name':'values','type':{'type':'array','items':'int'}}]}},{'name':'tags','type':{'type':'record','name':'Tags','fields':[{'name':'tagsTimeMicros','type':{'type':'array','items':'long'}}]}},{'name':'systolicPeaks','type':{'type':'record','name':'Peaks','fields':[{'name':'peaksTimeNanos','type':{'type':'array','items':'long'}}]}},{'name':'futureField','type':{'type':'map','values':'string'}}]}}]}
parsed=avro.schema.parse(json.dumps(schema))
t=1800000000000000
record={'fixtureNote':'Synthetic only, not vendor/device output','schemaVersion':6,'rawData':{'bvp':{'timestampStart':t,'samplingFrequency':64.0,'values':[1.25,-2.5]},'eda':{'timestampStart':t+1000,'samplingFrequency':4.0,'values':[0.5,0.75]},'temperature':{'timestampStart':t+2000,'samplingFrequency':4.0,'values':[30.5,30.75]},'accelerometer':{'timestampStart':t+3000,'samplingFrequency':32.0,'imuParams':{'physicalMin':-2,'physicalMax':2,'digitalMin':-32768,'digitalMax':32767},'x':[1,2],'y':[3,4],'z':[5,6]},'gyroscope':None,'steps':{'timestampStart':t,'samplingFrequency':1.0,'values':[3,0]},'tags':{'tagsTimeMicros':[t+123]},'systolicPeaks':{'peaksTimeNanos':[t*1000+123,t*1000+800000123]},'futureField':{'unrecognized':'retained','__proto__':'literal'}}}
for codec in ['null','deflate']:
    with open(out/f'embraceplus-{codec}.avro','wb') as f:
        w=avro.datafile.DataFileWriter(f,avro.io.DatumWriter(),parsed,codec=codec)
        w.sync_marker=bytes(range(16))
        for i in range(3):
            w.append(record);w.flush()
        w.close()
types={'type':'record','name':'AllTypes','namespace':'health_codec.fixture','fields':[{'name':'i','type':'int'},{'name':'l','type':'long'},{'name':'f','type':'float'},{'name':'d','type':'double'},{'name':'b','type':'boolean'},{'name':'bytes','type':'bytes'},{'name':'fixed','type':{'type':'fixed','name':'Three','size':3}},{'name':'enum','type':{'type':'enum','name':'Choice','symbols':['FIRST','SECOND']}},{'name':'map','type':{'type':'map','values':'long'}},{'name':'nullable','type':['null','string']},{'name':'tree','type':{'type':'record','name':'Tree','fields':[{'name':'value','type':'int'},{'name':'next','type':['null','Tree']}]}}]}
with open(out/'types.avro','wb') as f:
    w=avro.datafile.DataFileWriter(f,avro.io.DatumWriter(),avro.schema.parse(json.dumps(types)),codec='null')
    w.sync_marker=bytes(range(16))
    w.append({'i':-2147483648,'l':9223372036854775807,'f':1.25,'d':-2.5,'b':True,'bytes':b'\x00\x01\xff','fixed':b'xyz','enum':'SECOND','map':{'__proto__':-9223372036854775808},'nullable':'hello','tree':{'value':1,'next':{'value':2,'next':None}}})
    w.close()
for path in out.glob('*.avro'):
    with path.open('rb') as f:
        assert len(list(avro.datafile.DataFileReader(f,avro.io.DatumReader())))>0
manifest={'generator':'Apache Avro Python 1.12.0 DataFileWriter + DataFileReader roundtrip','license':'Original synthetic fixture schema/data; no participant or vendor recordings','files':[{'file':p.name,'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'bytes':p.stat().st_size} for p in sorted(out.glob('*.avro'))]}
(out/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
print(json.dumps(manifest))
