// Explicit developer tool, never run by imports/builds. Inputs are previously audited public schemas in .temp.
// Generated TypeScript is checked in; consumers do not download schemas or install generator dependencies.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {modelIntegrationPath} from './integration-paths.mjs';
const root=new URL('../',import.meta.url);
const specs=[
 ['withings','Withings','withings-reference/spec.json','https://developer.withings.com/api-reference/'],
 ['oura','Oura','oura-reference/openapi.json','https://cloud.ouraring.com/v2/docs'],
 ['whoop','Whoop','whoop-reference/openapi.json','https://developer.whoop.com/api/'],
 ['polar-accesslink','PolarAccessLink','polar-schema.json','https://www.polar.com/accesslink-api/'],
 ['garmin-personal','GarminPersonal','garmin-personal-openapi.json','https://developerportal.garmin.com/developer-programs/connect-developer-api'],
 ['intervals','Intervals','intervals-openapi.json','https://intervals.icu/api-docs.html'],
 ['ridewithgps','RideWithGps','rwgps-openapi.json','https://ridewithgps.com/api/v1/doc'],
 ['nightscout-v1','NightscoutV1','ns-lib-server-swagger.json','https://github.com/nightscout/cgm-remote-monitor'],
 ['nightscout-v3','NightscoutV3','ns-lib-api3-swagger.json','https://github.com/nightscout/cgm-remote-monitor'],
 ['google-health','GoogleHealth','google-health/discovery.json','https://developers.google.com/health/reference/rest'],
 ['biostrap','Biostrap','biostrap/current-openapi.json','https://developers.sensorbio.com/'],
 ['strava','Strava','strava-combined-models.json','https://developers.strava.com/docs/reference/'],
 ['suunto','Suunto','suunto-combined-models.json','https://apizone.suunto.com/'],
 ['google-health-beta','GoogleHealthBeta','google-health/v4beta.json','https://developers.google.com/health/reference/rest'],
 ['dexcom','Dexcom','dexcom/openapi.json','https://developer.dexcom.com/docs/swaggerv3'],
 ['wahoo','Wahoo','wahoo-example-models.json','https://cloud-api.wahooligan.com/'],
 ['concept2','Concept2','concept2-example-models.json','https://log.concept2.com/developers/documentation/'],
 ['trainingpeaks','TrainingPeaks','trainingpeaks-example-models.json','https://github.com/TrainingPeaks/PartnersAPI/wiki'],
];
const quote=s=>JSON.stringify(s);
const safe=s=>{const n=String(s).replace(/[^A-Za-z0-9_$]+/g,'_');return /^[A-Za-z_$]/.test(n)?n:'_'+n;};
const plain=s=>String(s??'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
const units=['millisecond','microsecond','nanosecond','second','minute','hour','milligram','microgram','kilogram','kilojoule','kilocalorie','percent','bpm','millivolt','microvolt'];
function hint(name,schema){
 const notes=[];if(schema.format)notes.push('Native '+plain(schema.format)+' representation.');
 const d=plain(schema.description).toLowerCase();const found=units.filter(u=>new RegExp('\\b'+u+'s?\\b').test(d));if(found.length)notes.push('Documented units/context: '+found.join(', ')+'.');
 if(/time|date|timestamp|ticks|clock/i.test(name))notes.push('Preserve the source clock/offset; no UTC or sampling inference.');
 if(/quality|status|score|confidence|accuracy/i.test(name))notes.push('Source-defined status/quality/score; not a cross-device clinical scale.');
 if(schema.nullable||schema.type==='null'||schema.anyOf?.some(x=>x.type==='null'))notes.push('May be null.');
 if(schema.readOnly)notes.push('Provider read-only field.');if(schema.writeOnly)notes.push('Documented write-only field; not asserted to appear in responses.');
 if(schema.deprecated)notes.push('Deprecated upstream; retained for compatibility.');
 if(schema.minimum!==undefined)notes.push('Documented minimum: '+schema.minimum+'.');if(schema.maximum!==undefined)notes.push('Documented maximum: '+schema.maximum+'.');
 if(!notes.length)notes.push('Native '+name.replace(/[_-]/g,' ')+' field; preserve its source meaning.');return notes.join(' ');
}
await mkdir(new URL('../src/models/',import.meta.url),{recursive:true});
const report=[];
for(const [provider,prefix,file,url]of specs){
 const bytes=await readFile(new URL('../.temp/'+file,import.meta.url)),document=JSON.parse(bytes),schemas=document.components?.schemas??document.definitions??document.schemas??{};
 const names=new Map(),used=new Set(),unresolved=new Set();for(const key of Object.keys(schemas)){let n=prefix+'Wire'+safe(key),i=2;while(used.has(n))n=prefix+'Wire'+safe(key)+'_'+i++;used.add(n);names.set(key,n);}
 let emitting='';const refName=(ref,inherit=false)=>{const key=decodeURIComponent(ref.split('/').at(-1)).replace(/~1/g,'/').replace(/~0/g,'~');const found=names.get(key)??names.get(ref);if(!found)unresolved.add(ref);if(found&&inherit&&schemas[key]?.discriminator&&(schemas[key].oneOf??schemas[key].anyOf??[]).some(v=>v.$ref?.split('/').at(-1)===emitting))return found+'Base';return found??'unknown';};
 function type(s={},depth=0,inherit=false){if(depth>40)return 'unknown';if(s===true||s===false||!s||typeof s!=='object')return 'unknown';
  let value;if(s.$ref)value=refName(s.$ref,inherit);
  else if(s.oneOf||s.anyOf)value='('+[...(s.oneOf??s.anyOf)].map(v=>type(v,depth+1)).join(' | ')+')'+(s.properties?' & '+object(s,depth+1):'');
  else if(s.allOf)value='('+s.allOf.map(v=>type(v,depth+1,true)).join(' & ')+(s.properties?' & '+object(s,depth+1):'')+')';
  else if(Array.isArray(s.type))value='('+s.type.map(t=>type({...s,type:t},depth+1)).join(' | ')+')';
  else if(s.type==='array'||s.items)value='readonly ('+type(s.items??{},depth+1)+')[]';
  else if(s.type==='object'||s.properties||s.additionalProperties)value=object(s,depth+1);
  else if(s.enum){const primitive=s.enum.filter(v=>v===null||['string','number','boolean'].includes(typeof v));value=primitive.map(quote).join(' | ')||'unknown';if(primitive.some(v=>typeof v==='string'))value+=' | (string & {})';}
  else if(s.type==='integer')value='number | `${bigint}`';
  else if(s.type==='number')value=s.format==='int64'||s.format==='uint64'?'number | `${bigint}`':'number';
  else if(s.type==='string')value='string';else if(s.type==='boolean')value='boolean';else if(s.type==='null')value='null';else value='unknown';
  if(s.enum&&s.type==='string')value=s.enum.map(quote).join(' | ')+' | (string & {})';
  return s.nullable&&value!=='null'?'('+value+') | null':value;
 }
 function object(s,depth){const properties=s.properties??{},required=new Set(s.required??[]),parts=['{'];
  // Unknown fields stay explicit rather than becoming any or being discarded.
  parts.push('readonly [field: string]: unknown;');for(const [key,v]of Object.entries(properties)){parts.push('/** '+hint(key,v).replace(/\*\//g,'')+' */');parts.push('readonly '+quote(key)+(required.has(key)?'':'?')+': '+type(v,depth+1)+';');}
  if(!Object.keys(properties).length&&s.additionalProperties&&typeof s.additionalProperties==='object')return '{ readonly [field: string]: '+type(s.additionalProperties,depth+1)+' }';
  parts.push('}');return parts.join('\n');
 }
 const lines=['/** Expected wire models generated from the previously audited primary schema.',
  ' * Unknown fields remain unknown; integer tokens outside the safe range may be decimal strings.',
  ' * Types document expected shapes; runtime parsers still enforce their own envelope/identity/size guards.',
  ' * @see '+url,' */'];
 for(const[key,s]of Object.entries(schemas)){emitting=key;if(s.discriminator&&(s.oneOf||s.anyOf)&&s.properties)lines.push('/** Shared discriminator base; derived schemas inherit fields without a recursive union. */','export type '+names.get(key)+'Base = '+object(s,0)+';');lines.push('/** Native schema '+key+'. @see '+url+' */');lines.push('export type '+names.get(key)+' = '+type(s)+';');}
 lines.push('/** Complete named-schema catalog; selecting a key retains that specific native shape. */','export interface '+prefix+'WireModels {');
 for(const[key,name]of names)lines.push('readonly '+quote(key)+': '+name+';');lines.push('}');
 const operations=[];
 const resolveResponse=(r,seen=new Set())=>{if(!r?.$ref?.startsWith('#/')||seen.has(r.$ref))return r;seen.add(r.$ref);const value=r.$ref.slice(2).split('/').reduce((v,k)=>v?.[k.replace(/~1/g,'/').replace(/~0/g,'~')],document);return value?resolveResponse(value,seen):r;};
 if(document.paths)for(const[path,verbs]of Object.entries(document.paths))for(const[method,op]of Object.entries(verbs)){if(!['get','post','put','patch','delete'].includes(method)||!op.responses)continue;const key=op.operationId??method.toUpperCase()+' '+path;const successes=Object.entries(op.responses).filter(([code])=>/^2\d\d$/.test(code)||code==='default'&&!Object.keys(op.responses).some(k=>/^2\d\d$/.test(k))).map(([code,response])=>{const r=resolveResponse(response),content=r.content??{};return r.schema??content['application/json']?.schema??content[Object.keys(content).find(k=>k.includes('json'))]?.schema??content['*/*']?.schema??(['204','205'].includes(code)?{type:'null'}:{});});operations.push({key,path,method,output:successes.length?successes.map(s=>type(s)).join(' | '):'unknown'});}
 if(document.resources){const visit=(resources)=>{for(const r of Object.values(resources)){for(const[key,m]of Object.entries(r.methods??{}))operations.push({key:m.id??key,path:m.path??'',method:String(m.httpMethod??'GET').toLowerCase(),output:m.response?type(m.response):'unknown'});visit(r.resources??{});}};visit(document.resources);}
 lines.push('/** Published response shapes, including operations not implemented by this package. This catalog does not grant access or add callable routes. */','export interface '+prefix+'WireResponses {');
 const duplicateOps=new Set();for(const op of operations){if(duplicateOps.has(op.key))continue;duplicateOps.add(op.key);lines.push('/** '+op.method.toUpperCase()+' '+op.path+'; preserve native fields. */','readonly '+quote(op.key)+': '+op.output+';');}lines.push('}');
 lines.push('/** Expected GET response indexed by the exact documented path template; no runtime route registration. */','export interface '+prefix+'WireGetResponses {');
 const getPaths=new Map();for(const op of operations.filter(op=>op.method==='get'))getPaths.set(op.path,[...(getPaths.get(op.path)??[]),op.key]);
 for(const[path,keys]of getPaths)lines.push('/** @see '+url+' */','readonly '+quote(path)+': '+prefix+'WireResponses['+keys.map(quote).join(' | ')+'];');lines.push('}');
 const modelPath=modelIntegrationPath(provider),destination=new URL('../'+modelPath,import.meta.url);
 await mkdir(new URL('./',destination),{recursive:true});await writeFile(destination,lines.join('\n\n')+'\n');
 await writeFile(new URL('../src/models/'+provider+'.ts',import.meta.url),`/** Compatibility type entry; canonical models are owned by the integration. */\nexport type * from '../${modelPath.slice(4).replace(/\.ts$/,'.js')}';\n`);
 report.push({provider,prefix,implementation:modelPath,source:file,sourceUrl:url,sourceSha256:createHash('sha256').update(bytes).digest('hex'),models:names.size,responseOperations:duplicateOps.size,unresolvedRefs:[...unresolved],properties:Object.values(schemas).reduce((n,s)=>n+Object.keys(s.properties??{}).length,0)});
}
await writeFile(new URL('../evidence/reports/model-generation-report.json',import.meta.url),JSON.stringify({generatedAt:'2026-10-21',status:'Expected schema shapes,not live validation or full response runtime validators',providers:report},null,2)+'\n');
console.log(JSON.stringify(report.map(({provider,models,responseOperations,unresolvedRefs})=>({provider,models,responseOperations,unresolvedRefs:unresolvedRefs.length}))));
