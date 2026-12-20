import {test} from 'node:test';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';
import {forceDimensionServerModule} from 'health-codec-node/force-dimension/server';
import {createHealthService} from 'health-codec-node/server';
import {decodeHealthWire} from 'health-codec/rpc/wire';
import {serverConfig,runForceDimensionServerProof} from './force-dimension-server-proof.mjs';
import {pythonPath} from './plux-test-runtime.mjs';
const grant=a=>({subject:a.token,targetUserId:'owner',deviceIds:['device']}),auth=token=>({token,transport:'test'});
export const options=(mode='normal',extra={})=>({pythonExecutable:pythonPath,libraryPath:resolve(mode+'.dll'),bridgePath:fileURLToPath(new URL('./force_dimension_fixture.py',import.meta.url)),selection:{index:1,serialNumber:65535,systemType:104},mode:'brake-monitor',operations:['dhdGetPosition','dhdGetForceAndTorque','dhdGetStatus'],timeoutMs:2000,closeTimeoutMs:1000,...extra});
async function call(s,id,command,actor='owner'){const r=await s.request(auth(actor),id,command),w=decodeHealthWire(r.bytes);assert.equal(w.ok,true,String(w.error?.code));return{id:r.sessionId,value:w.value};}
const list=(s,actor='owner')=>call(s,undefined,{operation:'list'},actor);
async function until(fn){for(let n=0;n<300;n++){if(fn())return;await delay(10);}assert.fail('Expected server state');}
test('registry is inert,strict,JSON-only and snapshots host paths,readers,selection and exact audiences',()=>{
 const input=serverConfig(options()),r=forceDimensionServerModule(input);input.device.libraryPath='forged';input.device.selection.serialNumber=3;input.device.operations.push('dhdSetForce');input.audience[0].subject='forged';const pinned=decodeHealthWire(r.moduleUrl.searchParams.get('config'));assert.equal(pinned.device.selection.serialNumber,65535);assert.equal(pinned.audience[0].subject,'owner');assert.equal(pinned.device.operations.length,3);assert.equal(r.resourceKeys.device,'force-dimension:serial:65535');assert.equal(r.cleanupTimeoutMs,3000);assert.equal(r.timeoutMs,30000);
 for(const patch of [{onObservation:()=>{}},{signal:new AbortController().signal},{providerModule:'code'},{fetch:()=>{}},{mode:'force'},{pythonExecutable:'python'},{operations:['dhdSetForce']}])assert.throws(()=>forceDimensionServerModule(serverConfig(options('normal',patch))));
 for(const extra of [{resourceIds:{device:'override'}},{audience:[]},{audience:[{subject:'owner',targetUserId:'owner',admin:true}]},{audience:[{subject:'owner',targetUserId:'owner'},{subject:'owner',targetUserId:'owner'}]}])assert.throws(()=>forceDimensionServerModule(serverConfig(options(),extra)));
 let invoked=0;assert.throws(()=>forceDimensionServerModule({get device(){invoked++;return{};},audience:[]}));assert.equal(invoked,0);
 const other=forceDimensionServerModule(serverConfig(options('other-path',{operations:['dhdGetStatus']})));assert.equal(other.resourceKeys.device,r.resourceKeys.device);assert.ok(Object.isFrozen(r.resourceKeys));
});
for(const sockets of [false,true])test('actual authenticated '+(sockets?'socket':'HTTP')+' workers preserve selected typed/native data and pinned setup',()=>runForceDimensionServerProof(serverConfig(options()),{sockets}));
test('exact subject+target admission and outer device grants are independent',async()=>{
 const registry=forceDimensionServerModule(serverConfig(options('normal',{pythonExecutable:resolve('absent-python.exe')})));
 const s=createHealthService({...registry,authorize:a=>({...grant(a),targetUserId:a.token==='owner'?'different':'owner'})});try{
  for(const actor of ['owner','outsider']){const session=await list(s,actor);assert.deepEqual(session.value.devices,[]);const r=await s.request(auth(actor),session.id,{operation:'start',deviceId:'device'});assert.equal(decodeHealthWire(r.bytes).error.code,'forbidden');}assert.equal(s.stats().quarantinedResources,0);
  const viewer=await list(s,'viewer');assert.deepEqual(viewer.value.devices.map(d=>d.source.handleId),['device']);
 }finally{assert.deepEqual(await s.close(),{forced:false});}
 const denied=createHealthService({...registry,authorize:a=>({...grant(a),deviceIds:[]})});try{const r=await list(denied);assert.deepEqual(r.value.devices,[]);await assert.rejects(denied.request(auth('owner'),r.id,{operation:'start',deviceId:'device'}),{code:'forbidden'});}finally{await denied.close();}
});
test('a registry-filtered principal cannot reserve the selected serial before authorization',async()=>{
 const config=serverConfig(options(),{audience:[{subject:'owner',targetUserId:'owner'}]}),s=createHealthService({...forceDimensionServerModule(config),authorize:grant});
 try{const denied=await list(s,'viewer');assert.deepEqual(denied.value.devices,[]);const reply=await s.request(auth('viewer'),denied.id,{operation:'start',deviceId:'device'});assert.equal(decodeHealthWire(reply.bytes).error.code,'forbidden');const owner=await list(s);await call(s,owner.id,{operation:'start',deviceId:'device'});assert.equal((await call(s,owner.id,{operation:'read',deviceId:'device',metric:'activity'})).value.status,'ok');}finally{assert.deepEqual(await s.close(),{forced:false});}
});
test('mandatory serial reservation excludes another session until native disconnect is acknowledged',async()=>{
 const s=createHealthService({...forceDimensionServerModule(serverConfig(options())),authorize:grant});try{
  const a=await list(s),b=await list(s,'viewer');await call(s,a.id,{operation:'start',deviceId:'device'});await assert.rejects(call(s,b.id,{operation:'start',deviceId:'device'},'viewer'),{code:'busy'});await call(s,a.id,{operation:'disconnect',deviceId:'device'});await call(s,b.id,{operation:'start',deviceId:'device'},'viewer');assert.equal((await call(s,b.id,{operation:'read',deviceId:'device',metric:'activity'},'viewer')).value.status,'ok');
 }finally{assert.deepEqual(await s.close(),{forced:false});}
});
test('native SDK errors are returned once as raw receipts and unauthorized commands never dispatch',async()=>{
 const s=createHealthService({...forceDimensionServerModule(serverConfig(options('read-error'))),authorize:grant});try{const a=await list(s);await call(s,a.id,{operation:'start',deviceId:'device'});const r=(await call(s,a.id,{operation:'read',deviceId:'device',metric:'activity'})).value;assert.equal(r.status,'ok');const native=r.data.activity.dhdGetPosition;assert.equal(native.kind,'error');assert.equal(native.raw.error.code,7);assert.ok(native.raw.error.message instanceof Uint8Array);const denied=await s.request(auth('owner'),a.id,{operation:'command',deviceId:'device',command:'setForce',request:{force:1}});assert.equal(decodeHealthWire(denied.bytes).error.code,'forbidden');}finally{assert.deepEqual(await s.close(),{forced:false});}
});
test('revocation during a pending native read prevents egress and confirms owned cleanup',async()=>{
 let allowed=true;const s=createHealthService({...forceDimensionServerModule(serverConfig(options('read-slow'))),authorize:a=>allowed?grant(a):null});
 try{const a=await list(s);await call(s,a.id,{operation:'start',deviceId:'device'});const pending=call(s,a.id,{operation:'read',deviceId:'device',metric:'activity'}),rejected=assert.rejects(pending,{code:'unauthorized'});await delay(40);allowed=false;await rejected;await until(()=>s.stats().sessions===0);assert.equal(s.stats().quarantinedResources,0);}finally{assert.deepEqual(await s.close(),{forced:false});}
});
test('restored authorization cannot clear quarantine from a revoked blocked native read',async()=>{
 let allowed=true;const s=createHealthService({...forceDimensionServerModule(serverConfig(options('read-hang',{timeoutMs:300,closeTimeoutMs:80}))),authorize:a=>allowed?grant(a):null});
 try{const a=await list(s);await call(s,a.id,{operation:'start',deviceId:'device'});const pending=call(s,a.id,{operation:'read',deviceId:'device',metric:'activity'}),rejected=assert.rejects(pending,{code:'unauthorized'});await delay(40);allowed=false;await rejected;await until(()=>s.stats().quarantinedResources===1);allowed=true;const b=await list(s,'viewer');await assert.rejects(call(s,b.id,{operation:'start',deviceId:'device'},'viewer'),{code:'busy'});}finally{assert.deepEqual(await s.close(),{forced:true});}
});
test('missing SDK or interpreter confirms no handle opened and does not quarantine a recoverable setup failure',async()=>{
 for(const extra of [{bridgePath:undefined},{pythonExecutable:resolve('missing-python.exe')}]){const s=createHealthService({...forceDimensionServerModule(serverConfig(options('missing-library',extra))),authorize:grant});try{const a=await list(s);const start=await call(s,a.id,{operation:'start',deviceId:'device'});assert.equal(start.value.status,'source-error');await call(s,a.id,{operation:'disconnect',deviceId:'device'});assert.equal(s.stats().quarantinedResources,0);}finally{assert.deepEqual(await s.close(),{forced:false});}}
});
for(const mode of ['wrong-serial','wrong-version'])test('acknowledged '+mode+' startup failure retains no quarantine',async()=>{
 const s=createHealthService({...forceDimensionServerModule(serverConfig(options(mode))),authorize:grant});try{const a=await list(s);assert.equal((await call(s,a.id,{operation:'start',deviceId:'device'})).value.status,'source-error');await call(s,a.id,{operation:'disconnect',deviceId:'device'});assert.equal(s.stats().quarantinedResources,0);}finally{assert.deepEqual(await s.close(),{forced:false});}
});
for(const mode of ['stop-error','init-hang'])test('unconfirmed '+mode+' startup cleanup retains serial quarantine after worker exit',async()=>{
 const device=options(mode,{timeoutMs:mode==='init-hang'?150:2000,closeTimeoutMs:80}),s=createHealthService({...forceDimensionServerModule(serverConfig(device)),authorize:grant});
 try{const a=await list(s);await assert.rejects(call(s,a.id,{operation:'start',deviceId:'device'}),{code:'source'});await until(()=>s.stats().quarantinedResources===1);const b=await list(s,'viewer');await assert.rejects(call(s,b.id,{operation:'start',deviceId:'device'},'viewer'),{code:'busy'});}finally{assert.deepEqual(await s.close(),{forced:true});}
});
for(const mode of ['close-stop-error','close-error','native-crash'])test('unconfirmed '+mode+' native cleanup cannot release a hardware resource on process death',async()=>{
 const s=createHealthService({...forceDimensionServerModule(serverConfig(options(mode))),authorize:grant});try{const a=await list(s);await call(s,a.id,{operation:'start',deviceId:'device'});if(mode==='native-crash')assert.equal((await call(s,a.id,{operation:'read',deviceId:'device',metric:'activity'})).value.status,'source-error');await assert.rejects(call(s,a.id,{operation:'disconnect',deviceId:'device'}),{code:'source'});await until(()=>s.stats().quarantinedResources===1);const b=await list(s,'viewer');await assert.rejects(call(s,b.id,{operation:'start',deviceId:'device'},'viewer'),{code:'busy'});}finally{assert.deepEqual(await s.close(),{forced:true});}
});
