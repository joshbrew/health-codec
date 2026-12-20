"""Read the pinned public header declarations as AST data. Never import/execute them."""
import ast, hashlib, json, struct, sys
text=open(sys.argv[1],encoding='utf-8').read()
env={}
for statement in ast.parse(text).body:
    if not isinstance(statement,ast.Assign) or not isinstance(statement.targets[0],ast.Name) or not isinstance(statement.value,ast.List):
        continue
    rows=[]
    try:
        for row in statement.value.elts:
            key=ast.literal_eval(row.elts[0]); value=row.elts[1]
            if isinstance(value,ast.List):
                spec=ast.literal_eval(value)[0]
            elif isinstance(value,ast.Call) and isinstance(value.func,ast.Name) and value.func.id=='OrderedDict' and isinstance(value.args[0],ast.Subscript):
                spec=env[value.args[0].value.id]
            else: raise ValueError('Unsupported declaration')
            rows.append((key,spec))
        env[statement.targets[0].id]=rows
    except (KeyError,ValueError,TypeError,AttributeError):
        pass
def size(spec): return spec if isinstance(spec,int) else sum(size(v) for _,v in spec)
group_names={'basic':{'SpO2':'spo2','flow_vol':'flowVolume','co_wedge':'cardiacWedge','ecg_extra':'ecgExtra'},'ext1':{'ecg_arrh':'ecgArrhythmia','ecg_12':'ecg12'},'ext2':{'eeg_bis':'bis','ent':'entropy'},'ext3':{'gasex':'gasExchange','flow_vol2':'flowVolume2','bal':'balanceGas','tono':'tonometry'}}
layouts=[('basic','basic_phdb'),('ext1','ext1_phdb'),('ext2','ext2_phdb'),('ext3','ext3_phdb')]
def expected(body,cls,layout):
    rows=[];offset=0
    def word(path,pos,width,signed=False):
        rows.append(dict(path=path,value=int.from_bytes(body[pos:pos+width],'little',signed=signed)))
    def raw(path,pos,width): rows.append(dict(path=path,hex=body[pos:pos+width].hex()))
    for native,spec in env[layout]:
        name=group_names.get(cls,{}).get(native,native); width=size(spec)
        if isinstance(spec,int): raw(name,offset,width)
        else:
            raw(name+'.raw',offset,width);pos=offset
            for field,sub in spec:
                n=size(sub)
                if field=='hdr':
                    word(name+'.header.status',pos,4);word(name+'.header.label',pos+4,2)
                elif isinstance(sub,list):
                    channel=int(field[-1])-1
                    raw(name+'.values.channels.'+str(channel)+'.raw',pos,n)
                    q=pos
                    for f,k in sub:
                        word(name+'.values.channels.'+str(channel)+'.'+f,q,k,True);q+=k
                elif cls=='ext2' and native=='nmt2' and field=='reserved': word(name+'.values.reservedWord',pos,2,True)
                elif field.startswith('reserved'):
                    if n>0: raw(name+'.reserved',pos,n)
                elif native=='eeg2' and field.startswith('montage_label'):
                    channel=int(field.split('_')[3])-1
                    index=channel*2+(1 if field.endswith('_p') else 0)
                    word(name+'.values.montage.'+str(index),pos,1)
                else:word(name+'.values.'+field,pos,n,n==2)
                pos+=n
        offset+=width
    assert offset==270,(cls,offset)
    return rows
vectors=[]
for seed in range(64):
    payload=bytearray();descriptors=[];parts=[]
    for j in range(4):
        class_id=(j+seed)%4;cls,layout=layouts[class_id]
        assert size(env[layout])==270
        body=bytes((i*37+seed*17+class_id*53)%256 for i in range(270))
        descriptors.append((len(payload),1+seed%3))
        time=0xfedcba98-seed-j
        payload.extend(struct.pack('<I',time)+body+bytes([seed,255-seed])+struct.pack('<H',0xb0a5|(class_id<<8)))
        parts.append(dict(cls=cls,time=time,class_id=class_id,expected=expected(body,cls,layout)))
    header=struct.pack('<HBBHIBBHh',40+len(payload),seed,10,65535-seed,0x12345678,0,0,0,0)
    desc=b''.join(struct.pack('<hB',o,t) for o,t in descriptors)+struct.pack('<hB',0,255)*4
    vectors.append(dict(record=(header+desc+payload).hex(),parts=parts))
print(json.dumps(dict(sourceTextSha256=hashlib.sha256(text.encode()).hexdigest(),vectors=vectors)))
