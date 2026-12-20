"""Extract the public Swagger JSON string without executing Garmin's web bundle."""
import ast, hashlib, json, pathlib, re, sys
source=pathlib.Path(sys.argv[1]).read_text(encoding='utf8')
for match in re.finditer(r"JSON\.parse\(('(?:\\.|[^'\\])*')\)",source):
    try: value=json.loads(ast.literal_eval(match.group(1)))
    except (ValueError,SyntaxError,json.JSONDecodeError): continue
    if isinstance(value,dict) and value.get('openapi') and 'Garmin' in value.get('info',{}).get('title',''):
        path=pathlib.Path(sys.argv[2]);path.write_text(json.dumps(value,indent=2)+'\n',encoding='utf8')
        operations=[{'method':method.upper(),'path':route,'id':op.get('operationId'),'summary':op.get('summary'),'parameters':op.get('parameters',[]),'responseCodes':list(op.get('responses',{}))} for route,item in value.get('paths',{}).items() for method,op in item.items() if method in ['get','post','put','patch','delete']]
        print(json.dumps({'info':value.get('info'),'servers':value.get('servers'),'security':value.get('security'),'securitySchemes':value.get('components',{}).get('securitySchemes'),'schemas':len(value.get('components',{}).get('schemas',{})),'operations':operations},indent=2))
        break
else: raise SystemExit('No public Garmin schema JSON literal found')
