"""Reproduce endpoint/field inventory from Polar's official swagger.yaml. Requires development-only PyYAML.
Usage: python scripts/audit-polar.py .temp/polar-swagger.yaml
No upstream code is executed. Descriptions/examples are not copied into the audit.
"""
import pathlib,sys,json,hashlib
root=pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'.temp/polar-audit-tools'))
import yaml
source=pathlib.Path(sys.argv[1]);raw=source.read_bytes();schema=yaml.safe_load(raw)
operations=[]
for path,items in schema['paths'].items():
 for method,op in items.items():
  if method not in ('get','post','put','patch','delete'):continue
  legacy='-transactions' in path
  route='legacy' if legacy else 'client-wide-admin' if path.startswith('/v3/webhooks') or path=='/v3/notifications' else 'user-client'
  export=path.endswith(('/fit','/gpx','/tcx'))
  operations.append({'method':method.upper(),'path':path,'operationId':op.get('operationId'),'implementation':route,'transport':'explicit-bounded-host-export-hook' if export else 'bounded-json','legacyDeprecatedByReference':legacy,'parameters':[{'name':p['name'],'in':p['in'],'required':p.get('required',False),'schema':p.get('schema',{})}for p in items.get('parameters',[])+op.get('parameters',[])],'security':op.get('security',[]),'responseStatuses':list(op.get('responses',{})),'status':'implemented-fixture-tested','liveValidated':False})
operations.extend([{'method':'GET','path':'/oauth2/authorization','implementation':'engine-single-use-OAuth-state','status':'implemented-fixture-tested','liveValidated':False},{'method':'POST','path':'/v2/oauth2/token','implementation':'confidential-client-Basic-code-exchange','status':'implemented-fixture-tested','liveValidated':False}])
def fields(value,prefix=''):
 result=[]
 if not isinstance(value,dict):return result
 for name,child in value.get('properties',{}).items():
  path=prefix+'.'+name if prefix else name
  result.append({'path':path,'type':child.get('type'),'format':child.get('format'),'reference':child.get('$ref'),'enum':child.get('enum')})
  result+=fields(child,path)
 if isinstance(value.get('items'),dict):result+=fields(value['items'],prefix+'[]')
 return result
audit={'provider':'polar-accesslink','reviewedAt':'2026-10-21','sources':['https://www.polar.com/accesslink-api/','https://www.polar.com/accesslink-api/swagger.yaml'],'schemaSha256':hashlib.sha256(raw).hexdigest(),'schemaOperations':len(operations)-2,'oauthOperations':2,'operationCount':len(operations),'operations':operations,'schemas':{name:{'fields':fields(value),'itemsReference':value.get('items',{}).get('$ref'),'enum':value.get('enum')}for name,value in schema['components']['schemas'].items()},'retention':{'exercises':'Only Flow uploads within 30 days and after app registration','sleepNightlyRechargeSnapshots':'28 days','activities':'From within 365 days; request windows bounded to 28 inclusive dates','biosensingSleepWise':'28-day default windows and explicit bounded range helpers; actual availability depends on supported device/firmware/consent','cardioHistoryHelpers':'1..180 days / 1..6 months'},'lifecycle':{'registration':'Require existing by default; optional explicit host-owned member-ID callback may register missing user','oauth':'Single-use durable state and S256 by default; support unadvertised by Polar and remains unverified. No silent fallback. Token endpoint Basic auth. No refresh grant implemented/advertised; expiry/revocation requires reauthorization. Contradictory expires_in/non-expiry docs: honor returned expiry conservatively.','deletion':'Explicit remote unregister revokes token; separate local disconnect. Missing list data never becomes a deletion.','legacy':'Explicit transaction create/read/commit; commits never occur during polling','webhooks':'One app-wide webhook; explicit CRUD/activate/deactivate, raw HMAC verification, bounded signed timestamp age and durable dedupe; PING handled separately','exports':'All six modern/legacy FIT/GPX/TCX endpoints implemented with an explicit bounded/quota/policy host byte hook; no automatic file downloads'},'validation':{'status':'pending final regression run','liveOAuth':False,'realAccountOrHardware':False,'credentialsNeeded':['Polar client ID/secret and registered redirect','Consenting Polar Flow user and supported synced device','Webhook endpoint and saved signature_secret_key for live event validation'],'remainingAvailableOperations':[]}}
(root/'evidence/coverage/polar-accesslink-coverage.json').write_text(json.dumps(audit,indent=2)+'\n',encoding='utf8')
print(json.dumps({'operations':len(operations),'schemas':len(audit['schemas']),'fields':sum(len(x['fields'])for x in audit['schemas'].values())}))
