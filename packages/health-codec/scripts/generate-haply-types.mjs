import fs from 'node:fs';
import {createHash} from 'node:crypto';
const reference=process.argv[2];if(!reference)throw Error('Pass a trusted directory containing ws.json,http.json,ws.yaml,http.yaml from the same public schema snapshot');
const dir='packages/health-codec/src/integrations/haply/';fs.mkdirSync(dir,{recursive:true});
const docs=Object.fromEntries(['ws','http'].map(n=>[n,JSON.parse(fs.readFileSync(reference+'/' +n+'.json'))]));
const schemas={};const labels={ws:'Ws',http:'Http'};
const allowed=new Set(['type','format','properties','required','items','additionalProperties','minimum','maximum','exclusiveMinimum','exclusiveMaximum','minItems','maxItems','enum','oneOf','anyOf','allOf']);
function normalize(s){
 const out={};for(const[k,v]of Object.entries(s)){
  if(k==='$ref'){out.ref=v.split('/').at(-1);continue;}
  if(!allowed.has(k))continue;
  if(k==='properties')out[k]=Object.fromEntries(Object.entries(v).map(([k,x])=>[k,normalize(x)]));
  else if(['items','additionalProperties'].includes(k)&&v&&typeof v==='object')out[k]=normalize(v);
  else if(['allOf','oneOf','anyOf'].includes(k))out[k]=v.map(normalize);
  else out[k]=v;
 }return out;
}
for(const n of ['ws','http'])schemas[n]=Object.fromEntries(Object.entries(docs[n].components.schemas).map(([k,v])=>[k,normalize(v)]));
// The prose protocol explicitly permits execute on each trigger;the YAML omits it on most entries.
for(const name of ['SessionCommands','SessionConfigure','Inverse3Configure','Inverse3Commands','VerseGripConfigure'])
 for(const value of Object.values(schemas.ws[name].properties))if(value.type==='object')value.properties={...value.properties,execute:{type:'boolean'}};
for(const name of ['VerseGripDeviceCommand','WirelessVerseGripDeviceCommand'])
 for(const value of Object.values(schemas.ws[name].properties.commands.properties))if(value.type==='object')value.properties={...value.properties,execute:{type:'boolean'}};
const prefix=n=>'Haply'+labels[n];
function type(s,n){
 let value;
 if(s.ref)value=prefix(n)+s.ref;
 else if(s.enum)value=s.enum.map(v=>JSON.stringify(v)).join(' | ');
 else if(s.oneOf||s.anyOf)value='('+ (s.oneOf||s.anyOf).map(x=>type(x,n)).join(' | ')+')';
 else if(s.allOf)value='('+s.allOf.map(x=>type(x,n)).join(' & ')+')';
 else if(s.type==='array')value='readonly ('+type(s.items??{},n)+')[]';
 else if(s.type==='object'||s.properties){
  const props=Object.entries(s.properties??{}).map(([key,v])=>{
   const hints={cursor_position:'Metres in the active application coordinate system.',cursor_velocity:'Metres per second in the active application coordinate system.',current_cursor_force:'Service control value;not an independently measured physical load.',orientation:'Named quaternion components;no reordering or normalization.',body_orientation:'Named native quaternion;no coordinate conversion.',extension_data:'Original native integer payload;receive and command lengths are distinct.',config:'Full native configuration;absence is not a default configuration.',state:'Native source state;no fabricated acquisition clock.',status:'Native reported flags;not physical control acknowledgement.',mount:'Native mount transform;input wrapping and snapshot layout differ.',control_mode:'Source mode label;no inferred transition.',sub_type:'Native hardware subtype;do not infer from structurally overlapping state fields.'};
   const notes=[];if(hints[key])notes.push(hints[key]);if(v.format)notes.push('Native '+v.format+'.');
   if(v.minimum!==undefined)notes.push('Minimum '+v.minimum+'.');if(v.maximum!==undefined)notes.push('Maximum '+v.maximum+'.');
   if(v.minItems!==undefined||v.maxItems!==undefined)notes.push('Array length '+(v.minItems??0)+'..'+(v.maxItems??'unbounded')+'.');
   if(/angular_position|angular_velocity|angles$/.test(key))notes.push('Native value;guide/schema unit conflict is unresolved. No conversion.');
   const note=notes.length?'/** '+notes.join(' ')+' */ ':'';
   return note+'readonly '+JSON.stringify(key)+(s.required?.includes(key)?'':'?')+': '+type(v,n)+';';
  });
  if(s.additionalProperties)props.push('readonly [key: string]: '+(s.additionalProperties===true?'HaplyJson':type(s.additionalProperties,n))+';');
  value=props.length?'{ '+props.join(' ')+' }':'Readonly<Record<string, never>>';
 }else value=({number:'number',integer:'number',boolean:'boolean',string:'string',null:'null'})[s.type]??'HaplyJson';
 return value;
}
let output='/** Authored TypeScript shapes derived from the published Inverse 3.5.0 interface facts.\n * Source hashes,known gaps and generator rules:source.json. No vendor prose or runtime is bundled.\n * Optionality follows the schemas;readers validate the selected envelope separately. */\nexport type HaplyJson = null | boolean | number | string | readonly HaplyJson[] | {readonly [key:string]:HaplyJson};\n';
for(const n of ['ws','http']){
 for(const[name,s]of Object.entries(schemas[n]))output+='/** Native '+labels[n]+' '+name+';no defaults or unit conversions. */\nexport type '+prefix(n)+name+' = '+type(s,n)+';\n';
 output+='export interface Haply'+labels[n]+'SchemaTypes {\n'+Object.keys(schemas[n]).map(name=>' readonly '+JSON.stringify(name)+': '+prefix(n)+name+';').join('\n')+'\n}\n';
}
const operations={};
for(const[path,item]of Object.entries(docs.http.paths))for(const[method,op]of Object.entries(item)){
 if(!op.operationId)continue;
 const parameters=[...(item.parameters??[]),...(op.parameters??[])];
 const pathKeys=[...path.matchAll(/\{([^}]+)\}/g)].map(m=>m[1]);
 const args={type:'object',properties:{},required:[]};
 for(const location of ['path','query']){
  const entries=parameters.filter(p=>p.in===location),keys=location==='path'?pathKeys:entries.map(p=>p.name);
  if(!keys.length)continue;
  const object={type:'object',properties:{},required:[]};
  for(const key of keys){const p=entries.find(p=>p.name===key);object.properties[key]=normalize(p?.schema??{type:'string'});if(location==='path'||p?.required)object.required.push(key);}
  args.properties[location]=object;if(object.required.length)args.required.push(location);
 }
 const body=op.requestBody?.content?.['application/json']?.schema;
 if(body){args.properties.body=normalize(body);if(op.requestBody.required)args.required.push('body');}
 const responses=Object.fromEntries(Object.entries(op.responses).map(([code,r])=>[code,r.content?.['application/json']?.schema?normalize(r.content['application/json'].schema):{type:'object',properties:{ok:{type:'boolean'},error:{type:'string'}},required:['ok','error']}]));
 operations[op.operationId]={method:method.toUpperCase(),path,input:args,responses,mutates:method!=='get',deprecated:!!op.deprecated||/Deprecated$|Alias$/.test(op.operationId)};
}
output+='export interface HaplyHttpRequests {\n'+Object.entries(operations).map(([id,o])=>' /** '+o.method+' '+o.path+(o.mutates?';mutates native state.':';native read.')+(o.deprecated?' Vendor compatibility route;use canonical replacement.':'')+' */\n readonly '+JSON.stringify(id)+': '+type(o.input,'http')+';').join('\n')+'\n}\n';
output+='export interface HaplyHttpSuccessTypes {\n'+Object.entries(operations).map(([id,o])=>' readonly '+JSON.stringify(id)+': '+type(o.responses['200'],'http')+';').join('\n')+'\n}\n';
output+='export type HaplyHttpOperation = keyof HaplyHttpRequests;\n';
fs.writeFileSync(dir+'native-types.ts',output);
for(const n of ['ws','http'])fs.writeFileSync(dir+n+'-schema.ts',"import type {HaplySchema} from './schema-types.js';\n/** Interface facts only;no vendor runtime,parser or prose. */\nexport const "+n+'Schemas: Readonly<Record<string,HaplySchema>> = '+JSON.stringify(schemas[n],null,2)+';\n');
fs.writeFileSync(dir+'http-operations.ts',"import type {HaplyHttpOperationSpec} from './schema-types.js';\n/** Version-pinned native routes;no requests are executed by this table. */\nexport const httpOperations: Readonly<Record<string,HaplyHttpOperationSpec>> = "+JSON.stringify(operations,null,2)+';\n');
const metadata=Object.fromEntries(Object.entries(operations).map(([id,s])=>[id,{method:s.method,path:s.path,mutates:s.mutates,deprecated:s.deprecated}]));
fs.writeFileSync(dir+'http-operation-info.ts',"import type {HaplyHttpOperation} from './types.js';\n/** Static native route facts;unused HTTP tools can be removed from a state-only bundle. */\nexport const haplyHttpOperations: Readonly<Record<HaplyHttpOperation,Readonly<{method:string;path:string;mutates:boolean;deprecated:boolean}>>> = /* @__PURE__ */ Object.freeze({\n"+Object.entries(metadata).map(([k,v])=>' '+JSON.stringify(k)+': /* @__PURE__ */ Object.freeze('+JSON.stringify(v)+')').join(',\n')+'\n});\n');
const source={schemaVersion:1,reviewedAt:'2026-11-03',serviceSchemaVersion:'3.5.0',documentationVersion:'3.5.x',status:'protocol-types-codecs-implemented',completedSteps:1,totalSteps:4,deviceBaselineComplete:false,
 references:['ws','http'].map(n=>({url:'https://docs.haply.co/specs/'+(n==='ws'?'asyncapi/service_ws.yaml':'openapi/service_http.yaml'),bytes:fs.statSync(reference+'/' +n+'.yaml').size,sha256:createHash('sha256').update(fs.readFileSync(reference+'/' +n+'.yaml')).digest('hex')})),
 counts:{wsSchemas:Object.keys(schemas.ws).length,httpSchemas:Object.keys(schemas.http).length,httpOperations:Object.keys(operations).length},
 generation:{source:'packages/health-codec/scripts/generate-haply-types.mjs',schemaFactsOnly:true,userSuppliedParsedJson:true,vendorDescriptionsCopied:false,runtimeDependencies:0,executeAddition:'Protocol prose grants execute to each configure/command trigger;missing fields added to the corresponding interface facts. No command is executed.'},
 conflicts:[{field:'joint angle units',guide:'Control Commands describes set_angular_position in degrees.',schema:'service_ws.yaml describes set_angular_position in radians.',policy:'Raw values only;no conversion or managed joint-position dispatch until resolved.'},{field:'control persistence',guide:'Control Commands says per-tick controls are forgotten and device returns idle when sends stop.',schema:'Inverse3Commands.set_cursor_force describes force remaining active until overwritten or session end.',policy:'No automatic finite output or physical-stop claim is derived from silence.'},{field:'SettingValue',schema:'type:object;description says any JSON type.',policy:'Schema-object contract is retained in explicit validators/types;scalar setting access requires clarification or raw host handling.'},{field:'oneOf wireless state variants',schema:'Branches are structurally overlapping because most properties are optional.',policy:'Validate matching alternatives without inferring subtype;actual subtype remains config.type/sub_type and raw source data.'}],
 documentation:['https://docs.haply.co/inverseSDK/service/realtime/websocket-protocol/','https://docs.haply.co/inverseSDK/service/realtime/control-commands/','https://docs.haply.co/inverseSDK/service/session-configuration/sessions/','https://docs.haply.co/inverseSDK/service/events/','https://docs.haply.co/inverseSDK/service/commons/types/','https://docs.haply.co/inverseSDK/service/migrations/3.5/'],
 remaining:["Transport/common handles are implemented separately in monitor-source.json;this protocol entry remains inert.","Managed finite output remains gated by unit/persistence/stop contract conflicts.","HTTP non-default format modes and scalar SettingValue conflict remain explicit follow-ups.","Actual vendor service/device/model/firmware/platform and throughput acceptance remains priority1,last."],
};
source.conflicts.push({field:'preset spelling',guide:'WebSocket prose example uses defaults.',schema:'Inverse3Configure.preset enum lists device_defaults.',policy:'Outbound enum follows the pinned schema;no alias is invented.'});
fs.writeFileSync(dir+'source.json',JSON.stringify(source,null,2)+'\n');
console.log(JSON.stringify(source.counts));
