// Explicit developer tool. Inputs are cached, previously audited primary documentation; never fetches or executes source examples.
import {readFile,writeFile,readdir} from 'node:fs/promises';
const root=new URL('../',import.meta.url),read=async p=>JSON.parse(await readFile(new URL(p,root),'utf8'));
const unknown=()=>({}),object=()=>({type:'object',properties:{}});
function merge(a,b){
 if(!Object.keys(a).length)return structuredClone(b);if(!Object.keys(b).length)return a;
 if(a.type!==b.type)return {anyOf:[a,b]};
 if(a.type==='object'){for(const[k,v]of Object.entries(b.properties??{}))a.properties[k]=merge(a.properties[k]??{},v);}
 if(a.type==='array')a.items=merge(a.items??{},b.items??{});return a;
}
function infer(v){if(v===null)return unknown();if(Array.isArray(v))return {type:'array',items:v.reduce((s,x)=>merge(s,infer(x)),{})};if(typeof v==='object')return {type:'object',properties:Object.fromEntries(Object.entries(v).map(([k,x])=>[k,infer(x)]))};return {type:typeof v};}
function examplePrefix(text){let depth=0,string=false,escape=false;for(let at=0;at<text.length;at++){const c=text[at];if(string){if(escape)escape=false;else if(c==='\\')escape=true;else if(c==='"')string=false;continue;}if(c==='"'){string=true;continue;}if(c==='{'||c==='[')depth++;if(c==='}'||c===']'){if(--depth===0){if(!/^[\s}\]]*$/.test(text.slice(at+1)))throw Error('Non-example suffix');return JSON.parse(text.slice(0,at+1));}}}throw Error('Incomplete example');}
function fields(rows){const tree=object();for(const{path,type}of rows){const tokens=path.replace(/^\$$/,'').replace(/\[\]/g,'.[]').split('.').filter(Boolean);let node=tree;for(const token of tokens){if(token==='[]'){node.type='array';node.items??=object();node=node.items;}else{node.type??='object';node.properties??={};node=node.properties[token]??=object();}}if(type==='array'){node.type='array';node.items??=unknown();delete node.properties;}else if(type!=='object'){node.type=type==='null'?undefined:type;delete node.properties;}}
 return tree;
}
function annotate(s,units={},path=''){if(!s||typeof s!=='object')return;if(s.properties)for(const[k,v]of Object.entries(s.properties)){v.nullable=true;if(units[k])v.description='Source units/context: '+units[k];if(/(^id$|_id$|Id$)/.test(k)&&v.type==='number')v.type='integer';annotate(v,units,path+'.'+k);}if(s.items)annotate(s.items,units,path+'[]');}
for(const p of ['wahoo','concept2']){const audit=await read('evidence/coverage/'+p+'-coverage.json'),schemas={},paths={};
 for(const op of audit.operations.filter(o=>o.methodName?.startsWith('client.')&&o.sampleFieldInventory?.length)){const name=op.methodName.slice(7),schema=fields(op.sampleFieldInventory);annotate(schema,audit.units);schemas[name]=schema;paths['/'+name]={get:{operationId:name,responses:{200:{schema:{$ref:'#/definitions/'+name}}}}};}
 if(p==='wahoo'){
  // Collections and exact reads show different optional fields; merge both documented views.
  for(const[single,list]of [['plan','plans'],['powerZone','powerZones'],['route','routes']]){const both=merge(schemas[single],schemas[list]?.items??{});schemas[single]=both;schemas[list]={type:'array',items:both};}
  const workout=merge(schemas.workout,schemas.workouts.properties.workouts.items);workout.properties.workout_summary=merge(workout.properties.workout_summary??{},schemas.workoutSummary);schemas.workout=workout;schemas.workouts.properties.workouts.items=workout;
 } else {
  // Read examples are sparse; the documented result representations in create/update responses expose the same resource's optional nested fields.
  let result=object();for(const op of audit.operations.filter(o=>/^logbook-users-(?:results-(?:get|post)|result-(?:get|patch))$/.test(o.id))){const s=fields(op.sampleFieldInventory),data=s.properties?.data;if(data)result=merge(result,data.type==='array'?data.items:data);}
  const add=(target,key,type,description)=>{target.properties??={};target.properties[key]??={type,...(description?{description}:{})};};
  for(const key of ['timezone','date_utc','verification_code'])add(result,key,'string');
  for(const key of ['stroke_rate','stroke_count','calories_total','wattminutes_total','drag_factor','rest_time','rest_distance'])add(result,key,'integer');
  const heart=object();for(const key of audit.data.heartRateFields)heart.properties[key]={anyOf:[{type:'integer'},{type:'string'}],description:'Source units/context: bpm; public prose says strings while examples use integer values.'};result.properties.heart_rate=merge(result.properties.heart_rate??{},heart);
  const metadata=object();for(const key of audit.data.metadataFields)metadata.properties[key]={description:'Documented metadata key; the metadata table does not declare a JSON type.'};result.properties.metadata=merge(result.properties.metadata??{},metadata);
  const targets=object();for(const key of audit.data.targetFields)add(targets,key,'integer');
  const segment=object();for(const key of ['time','distance','stroke_rate','calories_total','wattminutes_total','rest_time','rest_distance'])add(segment,key,'integer');for(const key of ['machine','type'])add(segment,key,'string');segment.properties.heart_rate=heart;segment.properties.targets=targets;
  const workout={type:'object',properties:{splits:{type:'array',items:segment},intervals:{type:'array',items:segment},targets}};
  result.properties.workout=merge(result.properties.workout??{},workout);
  annotate(result,{date:'monitor-local workout end',date_utc:'explicit GMT workout end',time:'tenth second',distance:'metre',rest_time:'tenth second',rest_distance:'metre'});schemas.result_record=result;
  if(schemas.result?.properties?.data)schemas.result.properties.data=result;
  if(schemas.results?.properties?.data)schemas.results.properties.data.items=result;
  // Catalog entries have a documented boolean/string discrepancy; retain both examples.
  const catalog=audit.operations.filter(o=>o.methodName?.startsWith('catalog.')&&o.sampleFieldInventory.length).map(o=>fields(o.sampleFieldInventory));schemas.challenge=catalog.reduce((s,v)=>merge(s,v.properties.data?.items??{}),{});
 }
 await writeFile(new URL('.temp/'+p+'-example-models.json',root),JSON.stringify({definitions:schemas,paths}));
}
const audit=await read('evidence/coverage/trainingpeaks-coverage.json'),schemas={},samples=new Map(),bad=[];
for(const file of (await readdir(new URL('.temp/trainingpeaks/wiki/',root))).filter(f=>f.endsWith('.md'))){const name=file.slice(0,-3),text=await readFile(new URL('.temp/trainingpeaks/wiki/'+file,root),'utf8');let schema={};
 for(const m of text.matchAll(/```(?:json)?\s*\n([\s\S]*?)```/g)){if(!/^\s*[\[{]/.test(m[1]))continue;try{schema=merge(schema,infer(JSON.parse(m[1])));}catch{
  // Some published samples contain ellipses, trailing commas and a surplus closing brace. Only inference adapts them; runtime JSON remains strict.
  try{schema=merge(schema,infer(examplePrefix(m[1].replace(/^\s*\.\.\.\s*$/gm,'').replace(/,\s*([}\]])/g,'$1'))));}catch{bad.push(name);}
 }}
 let target=schema.type==='array'?schema.items:schema;
 if(!target.type)target.type='object';target.properties??={};
 for(const row of text.split('\n').filter(l=>/^\s*\|/.test(l))){const cells=row.split('|').slice(1,-1).map(s=>s.trim());if(!cells[0]||!/^[A-Za-z][A-Za-z0-9]+$/.test(cells[0])||!/^int|^float|^double|^string|^datetime|^bool/i.test(cells[1]??''))continue;const type=/^int/i.test(cells[1])?'integer':/^float|^double/i.test(cells[1])?'number':/^bool/i.test(cells[1])?'boolean':'string';target.properties[cells[0]]=merge(target.properties[cells[0]]??{},{type,description:cells[2]?'Source units/context: '+cells[2]:undefined});}
 annotate(schema);schemas[name.replaceAll('-','_')]=schema;samples.set(name,schema);
}
const refs={workouts:'Workouts-Object',athleteWorkouts:'Workouts-Object',workout:'Workouts-Object',athleteWorkout:'Workouts-Object',metrics:'v2-Metrics-Object',athleteMetrics:'v2-Metrics-Object',events:'Event-Object',nextEvent:'Event-Object',routes:'Routes-Object',strength:'Strength-Workouts-Object',structure:'Workout-Structure-Object'};
const paths={};for(const[op,route]of Object.entries(audit.readOperations)){const page=route.source.split('/').at(-1);let schema=samples.get(refs[op]??page)??{};if(['array'].includes(route.shape)&&schema.type!=='array')schema={type:'array',items:schema};if(route.shape==='optional')schema={...schema,nullable:true};schemas['Response_'+op]=schema;paths['/'+op]={get:{operationId:op,responses:{200:{schema:{$ref:'#/definitions/Response_'+op}}}}};}
await writeFile(new URL('.temp/trainingpeaks-example-models.json',root),JSON.stringify({definitions:schemas,paths}));
await writeFile(new URL('.temp/example-model-gaps.json',root),JSON.stringify({trainingPeaksMalformedPublishedSamples:[...new Set(bad)],policy:'Example-derived fields are optional/nullable; null-only or undocumented values remain unknown. Malformed samples are not accepted by runtime parsers.'},null,2));
console.log('Prepared primary example/table contracts; no credentials, runtime schema download, or source execution.');
