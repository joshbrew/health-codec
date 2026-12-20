"""Original synthetic Core messages, independently encoded by Python msgpack1.1.2. No vendor recordings or runtime code."""
import sys,pathlib,json,hashlib,struct,math
root=pathlib.Path(__file__).resolve().parents[5]
sys.path.insert(0,str(root/'.temp/pupil-core-reference/python'))
import msgpack
here=pathlib.Path(__file__).resolve().parent
def norm(x):
    if isinstance(x,msgpack.ExtType): return {'$extension':{'type':x.code,'hex':x.data.hex()}}
    if isinstance(x,msgpack.Timestamp): return {'$extension':{'type':-1,'hex':x.to_bytes().hex()}}
    if isinstance(x,bytes): return {'$bytes':x.hex()}
    if isinstance(x,int) and not isinstance(x,bool) and abs(x)>9007199254740991: return {'$integer':str(x)}
    if isinstance(x,float):
        if math.isnan(x): return {'$float':'nan'}
        if math.isinf(x): return {'$float':'inf' if x>0 else '-inf'}
        if x==0 and math.copysign(1,x)<0: return {'$float':'-0'}
    if isinstance(x,dict): return {k:norm(v) for k,v in x.items()}
    if isinstance(x,(list,tuple)): return [norm(v) for v in x]
    return x
vectors=[]
def vector(label,value,packed=None):
    wire=packed if packed is not None else msgpack.packb(value,use_bin_type=True)
    actual=msgpack.unpackb(wire,raw=False,timestamp=0)
    vectors.append({'id':label,'hex':wire.hex(),'expected':norm(actual)})
for n in [-2**63,-2**53-1,-2**53,-2**32,-32769,-32768,-129,-128,-33,-32,-1,0,1,127,128,255,256,65535,65536,2**32-1,2**32,2**53-1,2**53,2**64-1]: vector('int:'+str(n),n)
for n in [-0.0,1.25,float('nan'),float('inf'),-float('inf')]: vector('float:'+repr(n),n)
for n in [0,1,15,16,31,32,255,256,65535,65536]: vector('string:'+str(n),'x'*n)
for n in [0,1,255,256,65535,65536]: vector('binary:'+str(n),bytes((i%256 for i in range(n))))
for n in [0,1,15,16,65535,65536]: vector('array:'+str(n),[True]*n)
for n in [0,1,15,16,1024]: vector('map:'+str(n),{str(i):i for i in range(n)})
for n in [0,1,2,3,4,8,16,255,256,65536]: vector('ext:'+str(n),msgpack.ExtType(23,bytes((i%256 for i in range(n)))))
for n in [msgpack.Timestamp(1,0),msgpack.Timestamp(2**33,123),msgpack.Timestamp(-1,999999999)]: vector('timestamp:'+repr(n),n)
for tag,fmt,value in [(0xcc,'B',1),(0xcd,'H',1),(0xce,'I',1),(0xcf,'Q',1),(0xd0,'b',-1),(0xd1,'h',-1),(0xd2,'i',-1),(0xd3,'q',-1),(0xca,'f',1.25),(0xcb,'d',1.25)]: vector('explicit-tag:'+hex(tag),value,bytes([tag])+struct.pack('>'+fmt,value))
vector('nested',{'__proto__':'native','a':[None,False,{'n':2**63+9,'bytes':b'\x00\xff'}]})
pupil={'topic':'pupil.0.3d','id':0,'method':'3d c++','timestamp':535741.715303987,'confidence':.95,'norm_pos':[.4,.6],'diameter':31.5,'ellipse':{'angle':90.,'center':[320.,240.],'axes':[30.,31.]},'diameter_3d':3.1,'model_confidence':1.,'theta':.1,'phi':.2,'circle_3d':{'normal':[0.,-1.,0.],'radius':1.55,'center':[0.,0.,20.]},'sphere':{'radius':12.,'center':[0.,0.,0.]},'projected_sphere':{'angle':0.,'center':[320.,240.],'axes':[30.,30.]}}
gaze={'topic':'gaze.3d.0.','timestamp':pupil['timestamp'],'confidence':.95,'norm_pos':[.2,.8],'gaze_normal_3d':[0.,0.,1.],'eye_center_3d':[0.,0.,0.],'gaze_point_3d':[1.,2.,300.],'base_data':[pupil]}
identity=[[1.,0.,0.],[0.,1.,0.],[0.,0.,1.]]
messages=[pupil,gaze,{**gaze,'topic':'gaze.3d.01.','gaze_normals_3d':{'0':[0.,0.,1.],'1':[0.,0.,1.]},'eye_centers_3d':{'0':[0.,0.,0.],'1':[1.,0.,0.]}},
 {'topic':'fixations','timestamp':pupil['timestamp'],'norm_pos':[.2,.8],'dispersion':1.1,'method':'3d gaze','duration':220.5,'confidence':.95,'base_data':[gaze]},
 {'topic':'blinks','type':'onset','timestamp':pupil['timestamp'],'confidence':.95,'base_data':[pupil],'record':True},
 {'topic':'blink','timestamp':100.,'start_timestamp':99.,'end_timestamp':101.,'duration':2.,'id':1},
 {'topic':'surfaces.desk','name':'desk','timestamp':100.,'surf_to_img_trans':identity,'img_to_surf_trans':identity,'gaze_on_surfaces':[{'topic':'gaze.3d.0._on_surface','norm_pos':[-.2,1.2],'confidence':.95,'on_surf':False,'base_data':['gaze.3d.0.',100.],'timestamp':100.}],'fixations_on_surfaces':[]},
 {'topic':'frame.world','width':2,'height':1,'index':1,'timestamp':100.,'format':'bgr'},
 {'topic':'annotation','label':'stimulus','timestamp':100.,'duration':.5,'custom':'retained'},
 {'topic':'logging.warning','name':'eye','levelname':'WARNING','msg':'synthetic','args':[],'created':1800000000.25,'process':123},
 {'topic':'notify.recording.has_started','subject':'recording.has_started','recording_path':'synthetic'},
 {'topic':'custom.sensor','native':2**63+9,'unknown':msgpack.ExtType(23,b'\x01\x02')}]
serialized=[]
for m in messages:
    extra=[b'\x00\x01\x02\x03\x04\x05'] if m['topic']=='frame.world' else []
    frames=[m['topic'].encode(),msgpack.packb(m,use_bin_type=True)]+extra
    serialized.append({'topic':m['topic'],'frames':[f.hex() for f in frames],'expected':norm(m)})
for name,data in [('vectors.json',vectors),('messages.json',serialized)]: (here/name).write_text(json.dumps(data,indent=2)+'\n',encoding='utf8')
manifest={'synthetic':True,'msgpackVersion':msgpack.__version__,'codecVectors':len(vectors),'messageVectors':len(serialized),'files':[{'file':name,'sha256':hashlib.sha256((here/name).read_bytes()).hexdigest()} for name in ['vectors.json','messages.json']]}
(here/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n',encoding='utf8')
print(json.dumps(manifest))
