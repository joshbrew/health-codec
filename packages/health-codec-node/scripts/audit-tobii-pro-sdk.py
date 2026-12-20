"""Read public names/signatures/constants from an explicitly supplied pinned wheel.
AST only:never imports/executes/installs vendor code or redistributes implementation.
"""
import ast
import hashlib
import json
from pathlib import Path
import sys
import zipfile

PIN='9b6a09cde04225a3fd63a0c6264810f65fa20192f98c6f318577ae5848a46bc3'
wheel=Path(sys.argv[1])
if hashlib.sha256(wheel.read_bytes()).hexdigest()!=PIN:raise SystemExit('SDK wheel hash does not match audited2.1.0 Windows-x64 pin')
prefix='tobii_research-2.1.0.data/purelib/'
result={'packageVersion':'2.1.0','wheelSha256':PIN,'executed':False,'moduleAttributes':['__version__'],'moduleFunctions':{},'classes':{},'subscriptionConstants':{},'capabilityConstants':{},'sourceHashes':{}}
with zipfile.ZipFile(wheel) as z:
    root=z.read(prefix+'tobii_research.py')
    tree=ast.parse(root)
    assert any(isinstance(n,ast.Assign) and any(isinstance(t,ast.Name) and t.id=='__version__' for t in n.targets) for n in tree.body)
    result['sourceHashes']['tobii_research.py']=hashlib.sha256(root).hexdigest()
    for name in sorted(z.namelist()):
        if not name.startswith(prefix+'tobiiresearch/implementation/') or not name.endswith('.py'):continue
        raw=z.read(name)
        result['sourceHashes'][Path(name).name]=hashlib.sha256(raw).hexdigest()
        t=ast.parse(raw)
        for n in t.body:
            if isinstance(n,ast.FunctionDef) and not n.name.startswith('_'):
                result['moduleFunctions'][n.name]=[a.arg for a in n.args.args]
            elif isinstance(n,ast.ClassDef) and not n.name.startswith('_'):
                properties,methods=[],{}
                for f in n.body:
                    if not isinstance(f,ast.FunctionDef) or f.name.startswith('_'):continue
                    if any(isinstance(d,ast.Name) and d.id=='property' for d in f.decorator_list):properties.append(f.name)
                    else:methods[f.name]=[a.arg for a in f.args.args if a.arg!='self']
                result['classes'][n.name]={'properties':properties,'methods':methods}
            elif isinstance(n,ast.Assign) and isinstance(n.value,ast.Constant) and isinstance(n.value.value,str):
                for target in n.targets:
                    if not isinstance(target,ast.Name):continue
                    if target.id.startswith('EYETRACKER_'):result['subscriptionConstants'][target.id]=n.value.value
                    if target.id.startswith('CAPABILITY_'):result['capabilityConstants'][target.id]=n.value.value
assert len(result['subscriptionConstants'])==18
out=Path(__file__).resolve().parents[2]/'health-codec/tests/fixtures/tobii-pro-sdk-surface.json'
if '--check' in sys.argv:
    if json.loads(out.read_text(encoding='utf-8'))!=result:raise SystemExit('SDK public surface snapshot is stale')
    print('Pinned SDK2.1 public names/signatures/constants/source hashes match;vendor code not executed')
else:
    out.write_text(json.dumps(result,indent=2)+'\n',encoding='utf-8')
    print('Wrote public SDK surface facts only:2module functions,18subscription constants and'+str(len(result['classes']))+'public classes;vendor code not executed')
