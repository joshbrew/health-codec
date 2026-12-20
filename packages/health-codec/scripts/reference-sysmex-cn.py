"""Independent synthetic CN wire/reference vectors;no vendor runtime or PDF content.
Run with Python3 and redirect JSON to a caller-selected development-only path.
"""
import base64,json
models=['CN-3000','CN-6000','CN-3500','CN-6500']
vectors=[]
def record(kind,count,values):
    fields=['']*count
    fields[0]=kind
    for slot,value in values.items():fields[slot-1]=value
    return '|'.join(fields)+'\r'
for i in range(128):
    model=models[i%4]
    # Every high ISO-8859-1 octet appears as a real native field byte.
    value=chr(128+i)+' '+['----.-','99999999.9','12345678901234567890',''][i%4]
    code=str(700+i)
    time=['20261101015959','20261101010000','', 'native-civil'][i%4]
    sample='000001^01^  SAMPLE-'+str(i)+'^B^E^M^'+str(i).zfill(4)
    comment='QC^'+code+'^202610310201^^LOT-'+str(i)+'\\QC^'+code+'^202610300159^^LOT-'+str(i)
    text=record('H',14,{2:'\\^&',5:model+'^00-30^00001^^^synthetic^LOCAL',13:'E1394-97'})
    text+=record('P',35,{2:'1',5:'SYNTHETIC-'+str(i),6:'^First^Last'})
    text+=record('O',31,{2:'1',4:sample,6:'R',12:'Q' if i%2 else 'N'})
    text+=record('R',14,{2:'1',3:'^^^'+code+'^Native-'+str(i)+'^^A^^^^6',4:value,5:'native/unit',7:'A^[native]^',9:'S',13:time})
    text+=record('C',5,{2:'1',3:'I',4:comment,5:'I'})
    text+=record('L',3,{2:'1',3:'N'})
    raw=text.encode('latin1')
    vectors.append({'bytes':base64.b64encode(raw).decode('ascii'),'model':model,'value':value,'time':time,'sample':sample,'code':code,'qc':comment,'sampleKind':'quality-control' if i%2 else 'sample'})
print(json.dumps({'generator':'independent Python3 byte reference','vectors':vectors},ensure_ascii=True))
