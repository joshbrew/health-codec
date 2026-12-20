"""DEV:hash-check published manufacturer text;compare native fields with independent PyYAML.
Clarius's non-YAML concatenated tgc scalar alone is quoted before safe loading.
No reference files,PyYAML,SDK,GUI or runtime are bundled by the package.
"""
import hashlib,json,re,sys
from pathlib import Path
sys.path.insert(0,sys.argv[3]);import yaml
root=Path(sys.argv[1]);manifest=json.loads(Path(sys.argv[2]).read_text(encoding='utf8'))
class Loader(yaml.SafeLoader):pass
Loader.add_constructor('tag:yaml.org,2002:timestamp',lambda loader,node:loader.construct_scalar(node))
vectors=[]
for p,meta in manifest['files'].items():
 data=(root/p).read_bytes();assert hashlib.sha256(data).hexdigest()==meta['localSha256'];text=data.decode('utf8')
 if p.endswith('.tgc'):
  header={};records=[]
  for line in text.splitlines():
   if not line.strip() or line.lstrip().startswith('#'):continue
   if line.startswith('frames:'):header['frames']=int(line.split(':',1)[1]);continue
   m=re.fullmatch(r'timestamp:\s*(\d+)\s*(.*)',line);assert m
   points=[]
   for depth,gain in re.findall(r'\{\s*([^,{}]+),\s*([^{}]+)\}',m[2]):
    parse=lambda s:re.fullmatch(r'([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)\s*(.*)',s.strip()).groups()
    d,du=parse(depth);g,gu=parse(gain);points.append(dict(depth=float(d),depthUnit=du,gain=float(g),gainUnit=gu))
   records.append(dict(timestamp=m[1],points=points))
  vectors.append(dict(path=p,kind='tgc',raw=text,header=header,records=records))
 elif '_imu' in p:
  records=list(yaml.load_all(text,Loader=Loader));vectors.append(dict(path=p,kind='imu',raw=text,native=records))
 else:
  normalized=re.sub(r'(?m)^(tgc:)\s*(.*)$',lambda m:m[1]+' '+json.dumps(m[2],ensure_ascii=False),text)
  vectors.append(dict(path=p,kind='metadata',raw=text,native=yaml.load(normalized,Loader=Loader)))
print(json.dumps(dict(sourceCommit=manifest['commit'],pyyamlVersion=yaml.__version__,independentYamlParser=True,onlyTgcScalarQuoted=True,timestampStringsPreserved=True,manufacturerSidecars=len(vectors),hardwareSdkImported=False,vectors=vectors),ensure_ascii=False))
