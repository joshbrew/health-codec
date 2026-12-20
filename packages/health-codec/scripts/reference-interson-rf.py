"""Original stdlib byte fixtures for pinned callback contracts;no vendor SDK/code execution."""
import array,hashlib,json,re,sys
from pathlib import Path
base=Path(sys.argv[1]);manifest=json.loads(Path(sys.argv[2]).read_text())
for p,pin in manifest['files'].items():assert hashlib.sha256((base/p).read_bytes()).hexdigest()==pin['sha256']
headers=[('IntersonSDKCxx/include/IntersonCxxImagingScan2DClass.h',241,'MAX_VECTORS'),('IntersonArraySDKCxx/include/IntersonArrayCxxImagingContainer.h',127,'NBOFLINES')]
for p,lines,field in headers:
 text=(base/p).read_text();assert re.search(r'MAX_RFSAMPLES\s*=\s*2048',text)and re.search(field+r'\s*=\s*'+str(lines),text)
rows=[]
for fmt,c in manifest['contracts'].items():
 count=c['lines']*c['samplesPerLine'];seed=191;values=array.array('h',(((i*73+seed)&65535)-65536 if ((i*73+seed)&65535)>=32768 else ((i*73+seed)&65535)for i in range(count)))
 total=sum(values);lo=min(values);hi=max(values);first=list(values[:12]);last=list(values[-12:])
 if sys.byteorder!='little':values.byteswap()
 raw=values.tobytes();name=fmt+'.synthetic.bin';(base/name).write_bytes(raw)
 rows.append({'format':fmt,'path':name,'count':count,'seed':seed,'sha256':hashlib.sha256(raw).hexdigest(),'sum':total,'min':lo,'max':hi,'first':first,'last':last})
print(json.dumps({'independentStdlibFixture':True,'upstreamCodeExecuted':False,'sourceHashesChecked':True,'frames':rows}))
