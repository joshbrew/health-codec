"""Extract pinned official Movesense YAML for model generation; optionally run its SBEM generator.
Development-only PyYAML required. Reads no device and loads no native library.
"""
import argparse,pathlib,sys,json,subprocess,os
parser=argparse.ArgumentParser();parser.add_argument('reference');parser.add_argument('output');parser.add_argument('--yaml-tools');parser.add_argument('--run-sbem-generator',action='store_true');args=parser.parse_args()
if args.yaml_tools:sys.path.insert(0,args.yaml_tools)
import yaml
reference=pathlib.Path(args.reference).resolve();output=pathlib.Path(args.output).resolve();output.mkdir(parents=True,exist_ok=True)
commit=subprocess.check_output(['git','-C',str(reference),'rev-parse','HEAD'],text=True).strip()
if commit!='87254d2a34b9e3569817e9218fb1a059c9c7b3e2':raise SystemExit('Reference differs from audited commit;review protocol/schema changes and update provenance first')
base=reference/'MovesenseCoreLib';docs=[]
for file in sorted((base/'resources/movesense-api').rglob('*.yaml')):
 docs.append({'file':file.relative_to(base).as_posix(),'document':yaml.safe_load(file.read_text())})
builtin=yaml.safe_load((base/'resources/whiteboard/builtinTypes/builtinTypes.yaml').read_text())
(output/'api-audit.json').write_text(json.dumps({'deviceCommit':commit,'docs':docs,'builtin':builtin},ensure_ascii=False))
if args.run_sbem_generator:
 globs=[str(base/'resources'/path) for path in ['whiteboard/builtinTypes/*.yaml','whiteboard/services/*.yaml','movesense-core/*.yaml','movesense-api/*.yaml','movesense-api/meas/*.yaml']]
 env=os.environ.copy();env['PYTHONIOENCODING']='utf-8'
 if args.yaml_tools:env['PYTHONPATH']=str(pathlib.Path(args.yaml_tools).resolve())
 result=subprocess.run([sys.executable,str(base/'tools/sbemCodeGenerator/sbemCodeGen.py'),*globs,str(base/'generated/GCCARM/Release')],cwd=output,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
 (output/'generator.log').write_bytes(result.stdout)
 if result.returncode:raise SystemExit('Official SBEM generator failed;inspect generator.log')
print(json.dumps({'resourceFiles':len(docs),'deviceCommit':commit,'sbemGeneratorExecuted':args.run_sbem_generator}))
