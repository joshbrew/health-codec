import test from 'node:test';
import assert from 'node:assert/strict';
import {actronikaServerModule} from 'health-codec-node/actronika/server';
import {createHealthService,startHealthDemoWorker} from 'health-codec-node/server';
import {connectHealthServer,healthSocketTransport} from 'health-codec/api/remote';
import {decodeHealthWire} from 'health-codec/rpc/wire';
const config=(extra={})=>({providerModule:new URL('./actronika-server-fixture.mjs',import.meta.url).href,resourceId:'selected-sdk-device',sourceId:'trusted-source',selection:{serialNumber:1234,outputType:2,deviceType:17826049},...extra});
const grant=(subject='owner',targetUserId='participant')=>({subject,targetUserId,deviceIds:['vest']});
const auth=subject=>({token:subject,transport:'test'});
async function call(service,subject,id,command){const r=await service.request(auth(subject),id,command);return{id:r.sessionId,...decodeHealthWire(r.bytes)};}
async function ready(service,subject='owner'){const r=await call(service,subject,undefined,{operation:'list'}),s=await call(service,subject,r.id,{deviceId:'vest',operation:'start',request:{sourceId:'attacker',selection:{serialNumber:99},logs:true}});assert.equal(s.value.status,'ready');return r.id;}
const serviceFor=(c=config(),authorize=({token})=>grant(token))=>createHealthService({...actronikaServerModule(c),authorize,timeoutMs:3000,maxPending:1});

test('trusted configuration is inert,copied,pinned and rejects code/log/setup ambiguity',()=>{
 const c=config(),module=actronikaServerModule(c);c.selection.serialNumber=99;
 assert.equal(decodeHealthWire(module.moduleUrl.searchParams.get('config')).selection.serialNumber,1234);assert.equal(module.resourceKeys.vest,'actronika:selected-sdk-device');assert.equal(module.cleanupTimeoutMs,7000);
 for(const extra of [{providerModule:'https://example.test/host.mjs'},{providerModule:config().providerModule+'?retarget=1'},{logs:true},{device:{logs:true}},{sdkGlobalLogAudience:[]},{sdkGlobalLogAudience:[{subject:'owner'}]},{selection:{serialNumber:0,outputType:0,deviceType:-1}}])assert.throws(()=>actronikaServerModule(config(extra)));
 let getters=0;assert.throws(()=>actronikaServerModule(Object.defineProperty(config(),'providerModule',{get(){getters++;return'bad';}})));assert.equal(getters,0);
});
test('framework route fixes setup and exposes only read-only status',async()=>{
 const s=serviceFor();try{
  const id=await ready(s),cap=await call(s,'owner',id,{deviceId:'vest',operation:'capabilities'});assert.deepEqual(cap.value.commands,['status']);assert.deepEqual(cap.value.reservedCommands,['status']);
  const r=await call(s,'owner',id,{deviceId:'vest',operation:'read',metric:'events'});assert.equal(r.value.raw.sourceId,'trusted-source');assert.equal(r.value.raw.record.serialNumber,1234);assert.equal(r.value.raw.nativeTick,33n);assert.deepEqual(r.value.raw.view,new Uint8Array([7,9]));
  const profile=await call(s,'owner',id,{deviceId:'vest',operation:'read',metric:'profile'});assert.equal(profile.value.data.profile.logs,false);assert.equal(profile.value.data.profile.device.serialNumber,1234);
  assert.equal((await call(s,'owner',id,{deviceId:'vest',operation:'command',command:'play',request:{}})).error.code,'forbidden');
 }finally{assert.equal((await s.close()).forced,false);}
});
test('terminal status keeps original native error after the event stream closes',async()=>{
 const s=serviceFor();try{
  const id=await ready(s,'terminal');await call(s,'terminal',id,{deviceId:'vest',operation:'read',metric:'events'});
  const failed=await call(s,'terminal',id,{deviceId:'vest',operation:'read',metric:'events'});assert.notEqual(failed.value.status,'ok');
  const status=await call(s,'terminal',id,{deviceId:'vest',operation:'command',command:'status'});
  assert.equal(status.value.data.closed,true);assert.equal(status.value.data.lastConnectionEvent.record.state,3);assert.equal(status.value.data.lastConnectionEvent.record.error,-17);assert.equal(status.value.data.lastConnectionEvent.nativeTick,33n);
 }finally{assert.equal((await s.close()).forced,false);}
});
test('reserved diagnostics cross an occupied ordinary server/read lane',async()=>{
 const s=serviceFor();let pending;try{
  const id=await ready(s,'held');pending=call(s,'held',id,{deviceId:'vest',operation:'read',metric:'events'}).catch(e=>e);
  for(let n=0;n<100&&!s.stats().pending;n++)await new Promise(r=>setTimeout(r,1));
  const r=await call(s,'held',id,{deviceId:'vest',operation:'command',command:'status'});assert.equal(r.value.status,'ok');assert.equal(r.value.data.closed,false);
 }finally{assert.equal((await s.close()).forced,false);await pending;}
});
test('SDK-global logs require the exact subject and target before provider import',async()=>{
 for(const [subject,target] of [['unauthorized','participant'],['authorized','other']]){
  const c=config({providerModule:new URL('./NO-SDK-SHOULD-IMPORT.mjs',import.meta.url).href,sdkGlobalLogAudience:[{subject:'authorized',targetUserId:'participant'}]}),s=serviceFor(c,()=>grant(subject,target));
  const module=await import(actronikaServerModule(c).moduleUrl.href);await assert.rejects(module.createDevices(grant(subject,target)),/SDK-global logs are not authorized/);
  try{const r=await call(s,'unauthorized',undefined,{operation:'list'});assert.equal(r.ok,false);assert.equal(r.error.code,'source');}finally{await s.close();}
 }
 const s=serviceFor(config({sdkGlobalLogAudience:[{subject:'owner',targetUserId:'participant'}]}));try{
  const id=await ready(s);const r=await call(s,'owner',id,{deviceId:'vest',operation:'read',metric:'events'});assert.equal(r.value.raw.scope,'sdk-global');assert.equal(r.value.raw.record.message,'native source log');
  const status=await call(s,'owner',id,{deviceId:'vest',operation:'command',command:'status'});assert.equal(status.value.data.lastConnectionEvent,null);assert.equal(JSON.stringify(status.value,(_,v)=>typeof v==='bigint'?String(v):v).includes('native source log'),false);
 }finally{await s.close();}
});
test('egress authorization revocation prevents delivery of a pending SDK-global log',async()=>{
 let allowed=true;const s=serviceFor(config({sdkGlobalLogAudience:[{subject:'delayed-logs',targetUserId:'participant'}]}),()=>allowed?grant('delayed-logs'):null);
 try{const id=await ready(s,'delayed-logs');const pending=call(s,'delayed-logs',id,{deviceId:'vest',operation:'read',metric:'events'});await new Promise(r=>setTimeout(r,15));allowed=false;await assert.rejects(pending,e=>e.code==='unauthorized');}finally{assert.equal((await s.close()).forced,false);}
});
test('shared resource exclusion and forced cleanup retain quarantine across subjects',async()=>{
 const s=serviceFor();try{
  const id=await ready(s,'forced'),other=await call(s,'owner',undefined,{operation:'list'});
  await assert.rejects(call(s,'owner',other.id,{deviceId:'vest',operation:'start'}),e=>e.code==='busy');
  await assert.rejects(call(s,'forced',id,{deviceId:'vest',operation:'disconnect'}),e=>e.code==='source');
  for(let n=0;n<200&&!s.stats().quarantinedResources;n++)await new Promise(r=>setTimeout(r,5));
  assert.equal(s.stats().quarantinedResources,1);await assert.rejects(call(s,'owner',other.id,{deviceId:'vest',operation:'start'}),e=>e.code==='busy');
 }finally{assert.equal((await s.close()).forced,true);}
});
test('failed startup with unconfirmed native ownership is quarantined',async()=>{
 const s=serviceFor();try{
  const r=await call(s,'failed-start',undefined,{operation:'list'});await assert.rejects(call(s,'failed-start',r.id,{deviceId:'vest',operation:'start'}),e=>e.code==='source');
  for(let n=0;n<200&&!s.stats().quarantinedResources;n++)await new Promise(r=>setTimeout(r,5));assert.equal(s.stats().quarantinedResources,1);
 }finally{assert.equal((await s.close()).forced,true);}
});
for(const sockets of [false,true])test('actual '+(sockets?'socket':'HTTP')+' worker route preserves data and excludes native output',async()=>{
 const server=await startHealthDemoWorker({...actronikaServerModule(config()),deviceIds:['vest'],ownerId:'owner',sockets});let client;
 try{
  client=await connectHealthServer(sockets?healthSocketTransport(server.url.replace('http:','ws:')+'/socket',{token:server.token}):server.url,sockets?undefined:{token:server.token});
  const d=await client.start('vest',{selection:{serialNumber:99},logs:true});assert.equal('api'in d,false);assert.equal(client.targetUserId,'owner');
  const r=await d.getEvents();assert.equal(r.status,'ok');assert.equal(r.raw.scope,'device');assert.equal(r.raw.record.serialNumber,1234);
  const status=await d.command('status');assert.equal(status.status,'ok');assert.equal(status.data.descriptor.device.serialNumber,1234);
  await assert.rejects(d.command('ski_stopAll',{}),e=>e.code==='forbidden');
 }finally{await client?.close();assert.equal((await server.close()).forced,false);}
});
