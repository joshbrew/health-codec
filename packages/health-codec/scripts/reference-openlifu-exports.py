"""Development only:hash-checked planning AST field audit and isolated pure Run serializer.
No planning package,NumPy,xarray,serial,GUI or simulator modules are imported.
"""
import ast,dataclasses,hashlib,json,sys,types
from pathlib import Path
base=Path(sys.argv[1]);manifest=json.loads(Path(sys.argv[2]).read_text(encoding='utf8'))
trees={}
for p,meta in manifest['files'].items():
 data=(base/p).read_bytes();assert hashlib.sha256(data).hexdigest()==meta['localSha256']
 if p.endswith('.py'):trees[p]=ast.parse(data.decode('utf8'))
models=[]
for row in manifest['models']:
 cls=next(n for n in trees[row['source']].body if isinstance(n,ast.ClassDef) and n.name==row['class'])
 fields=[n.target.id for n in cls.body if isinstance(n,ast.AnnAssign) and isinstance(n.target,ast.Name)]
 models.append(dict(type=row['type'],source=row['source'],sourceClass=row['class'],fields=fields))
run=next(n for n in trees['src/openlifu/plan/run.py'].body if isinstance(n,ast.ClassDef) and n.name=='Run')
module=types.ModuleType('health_codec_run_reference');module.__dict__.update(dataclass=dataclasses.dataclass,json=json,PYFUSEncoder=json.JSONEncoder);sys.modules[module.__name__]=module
code=ast.Module(body=[ast.ImportFrom(module='__future__',names=[ast.alias(name='annotations')],level=0),run],type_ignores=[]);ast.fix_missing_locations(code)
exec(compile(code,'pinned-run-only.py','exec'),module.__dict__)
vectors=[]
for i in range(256):
 fields=dict(id=None if i%7==0 else 'run_'+str(i),name='Native É '+str(i),success_flag=[None,False,True][i%3],note='note\n'+chr(0x3b1+i%20),session_id='session_'+str(i%5),solution_id=None if i%2 else 'sol')
 r=module.Run(**fields);raw=r.to_json(compact=bool(i%2));assert json.loads(raw)==fields
 vectors.append(dict(raw=raw,expected=fields))
print(json.dumps(dict(sourceCommit=manifest['commit'],models=models,runVectors=vectors,pureUpstreamRunClassExecuted=True,stdlibEncoderSubstituted=True,planningRuntimeImported=False)))
