import {test} from 'node:test';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';
import {openHapticsServerModule} from 'health-codec-node/openhaptics/server';
import {createHealthService} from 'health-codec-node/server';
import {decodeHealthWire} from 'health-codec/rpc/wire';
import {serverConfig,runOpenHapticsServerProof} from './openhaptics-server-proof.mjs';
import {openHapticsTestOptions as options,allOpenHapticsReads} from './openhaptics-test-runtime.mjs';
const grant=a=>({subject:a.token,targetUserId:'owner',deviceIds:['device']}),auth=token=>({token,transport:'test'});
async function call(s,id,command,actor='owner'){const r=await s.request(auth(actor),id,command),w=decodeHealthWire(r.bytes);assert.equal(w.ok,true,String(w.error?.code));return {id:r.sessionId,value:w.value};}
const list=(s,actor='owner')=>call(s,undefined,{operation:'list'},actor);
async function until(fn){for(let n=0;n<400;n++){if(await fn())return;await delay(10);}assert.fail('Expected server state');}

test('registry validates inert canonical data and snapshots byte serials,paths,buffers and exact audiences',()=>{
 const input=serverConfig(options()),r=openHapticsServerModule(input);input.device.libraryPath='forged';input.device.selection.serialNumber[0]=0;input.device.reads[0]={...input.device.reads[0],count:16};input.audience[0].subject='forged';const pinned=decodeHealthWire(r.moduleUrl.searchParams.get('config'));assert.deepEqual(pinned.device.selection.serialNumber,new Uint8Array([79,72,255]));assert.equal(pinned.device.reads[0].count,6);assert.equal(pinned.audience[0].subject,'owner');assert.equal(r.resourceKeys.device,'openhaptics:serial:'+createHash('sha256').update(new Uint8Array([79,72,255])).digest('hex'));assert.equal(r.cleanupTimeoutMs,2500);assert.equal(r.timeoutMs,30000);assert.ok(Object.isFrozen(r.resourceKeys));
 for(const patch of [{onObservation:()=>{}},{signal:new AbortController().signal},{providerModule:'code'},{fetch:()=>{}},{mode:'servo'},{pythonExecutable:'python'},{reads:[{parameter:'HD_CURRENT_FORCE',accessor:'hdSetDoublev',count:3}]}])assert.throws(()=>openHapticsServerModule(serverConfig(options('normal',patch))));
 for(const extra of [{resourceKeys:{device:'override'}},{audience:[]},{audience:[{subject:'owner',targetUserId:'owner',admin:true}]},{audience:[{subject:'owner',targetUserId:'owner'},{subject:'owner',targetUserId:'owner'}]},{audience:[{subject:'owner',targetUserId:'\ud800'}]}])assert.throws(()=>openHapticsServerModule(serverConfig(options(),extra)));
 let invoked=0;assert.throws(()=>openHapticsServerModule({get device(){invoked++;return{};},audience:[]}));assert.equal(invoked,0);
});
test('resource key preserves exact byte identity and is independent of path/configuration/reader aliases',()=>{
 const a=openHapticsServerModule(serverConfig(options())),b=openHapticsServerModule(serverConfig(options('other-config',{libraryPath:resolve('different.dll'),bridgeLibraryPath:resolve('other-monitor.dll'),reads:[{parameter:'HD_CURRENT_FORCE',accessor:'hdGetFloatv',count:3}]})));
 assert.equal(a.resourceKeys.device,b.resourceKeys.device);
 const c=openHapticsServerModule(serverConfig(options('normal',{selection:{configName:'normal',serialNumber:new Uint8Array([79,72,239,191,189])}})));assert.notEqual(a.resourceKeys.device,c.resourceKeys.device);
 const long=openHapticsServerModule(serverConfig(options('normal',{selection:{configName:'normal',serialNumber:new Uint8Array(1024).fill(255)}})));assert.equal(long.resourceKeys.device.length,a.resourceKeys.device.length);
});
for(const sockets of [false,true])test('actual authenticated '+(sockets?'socket':'HTTP')+' workers preserve pinned setup and concrete native receipts',()=>runOpenHapticsServerProof(serverConfig(options()),{sockets}));
test('exact audience and outer device grants independently gate registration before any native work',async()=>{
 const registry=openHapticsServerModule(serverConfig(options('normal',{pythonExecutable:resolve('absent-python.exe')})));
 const s=createHealthService({...registry,authorize:a=>({...grant(a),targetUserId:a.token==='owner'?'different':'owner'})});try{
  for(const actor of ['owner','outsider']){const a=await list(s,actor);assert.deepEqual(a.value.devices,[]);const reply=await s.request(auth(actor),a.id,{operation:'start',deviceId:'device'});assert.equal(decodeHealthWire(reply.bytes).error.code,'forbidden');}assert.equal(s.stats().quarantinedResources,0);assert.deepEqual((await list(s,'viewer')).value.devices.map(d=>d.source.handleId),['device']);
 }finally{assert.deepEqual(await s.close(),{forced:false});}
 const denied=createHealthService({...registry,authorize:a=>({...grant(a),deviceIds:[]})});try{const a=await list(denied);assert.deepEqual(a.value.devices,[]);await assert.rejects(denied.request(auth('owner'),a.id,{operation:'start',deviceId:'device'}),{code:'forbidden'});}finally{await denied.close();}
});
test('filtered principal cannot squat on a serial by attempting unauthorized setup',async()=>{
 const s=createHealthService({...openHapticsServerModule(serverConfig(options(),{audience:[{subject:'owner',targetUserId:'owner'}]})),authorize:grant});try{const denied=await list(s,'viewer');assert.deepEqual(denied.value.devices,[]);const reply=await s.request(auth('viewer'),denied.id,{operation:'start',deviceId:'device'});assert.equal(decodeHealthWire(reply.bytes).error.code,'forbidden');const a=await list(s);await call(s,a.id,{operation:'start',deviceId:'device'});assert.equal((await call(s,a.id,{operation:'read',deviceId:'device',metric:'activity'})).value.status,'ok');}finally{assert.deepEqual(await s.close(),{forced:false});}
});
test('service-local serial reservation spans workers until acknowledged disconnect',async()=>{
 const s=createHealthService({...openHapticsServerModule(serverConfig(options())),authorize:grant});try{const a=await list(s),b=await list(s,'viewer');await call(s,a.id,{operation:'start',deviceId:'device'});await assert.rejects(call(s,b.id,{operation:'start',deviceId:'device'},'viewer'),{code:'busy'});await call(s,a.id,{operation:'disconnect',deviceId:'device'});await call(s,b.id,{operation:'start',deviceId:'device'},'viewer');assert.equal((await call(s,b.id,{operation:'read',deviceId:'device',metric:'activity'},'viewer')).value.status,'ok');}finally{assert.deepEqual(await s.close(),{forced:false});}
});
test('all49 selected native formats survive server egress without a native API escape',async()=>{
 const s=createHealthService({...openHapticsServerModule(serverConfig(options('normal',{reads:allOpenHapticsReads}))),authorize:grant});try{const a=await list(s);await call(s,a.id,{operation:'start',deviceId:'device'});const r=(await call(s,a.id,{operation:'read',deviceId:'device',metric:'activity'})).value;assert.equal(r.status,'ok');assert.equal(Object.keys(r.data.activity).length,49);assert.deepEqual(r.data.activity.HD_DEVICE_SERIAL_NUMBER.values,new Uint8Array([79,72,255]));assert.equal(r.data.activity.HD_CURRENT_ENCODER_VALUES.values[0],-2147483648n);assert.equal(r.data.activity.HD_UPDATE_RATE.values[0],1);}finally{assert.deepEqual(await s.close(),{forced:false});}
});
test('native getter errors stay typed data and denied commands never dispatch',async()=>{
 const s=createHealthService({...openHapticsServerModule(serverConfig(options('read-error'))),authorize:grant});try{const a=await list(s);await call(s,a.id,{operation:'start',deviceId:'device'});const r=(await call(s,a.id,{operation:'read',deviceId:'device',metric:'activity'})).value;assert.equal(r.status,'ok');const bad=r.data.activity.HD_CURRENT_POSITION;assert.equal(bad.kind,'error');assert.deepEqual(bad.errors.map(e=>e.hHD),[99,7]);assert.ok(Object.is(bad.raw.values[0],-0));assert.equal(r.data.activity.HD_CURRENT_FORCE.kind,'success');const denied=await s.request(auth('owner'),a.id,{operation:'command',deviceId:'device',command:'hdSetDoublev',request:{parameter:'HD_CURRENT_FORCE',values:[1,2,3]}});assert.equal(decodeHealthWire(denied.bytes).error.code,'forbidden');}finally{assert.deepEqual(await s.close(),{forced:false});}
});
test('revocation during native read blocks egress and confirms owned cleanup',async()=>{
 let allowed=true;const s=createHealthService({...openHapticsServerModule(serverConfig(options('read-slow'))),authorize:a=>allowed?grant(a):null});try{const a=await list(s);await call(s,a.id,{operation:'start',deviceId:'device'});const pending=call(s,a.id,{operation:'read',deviceId:'device',metric:'activity'}),rejected=assert.rejects(pending,{code:'unauthorized'});await delay(40);allowed=false;await rejected;await until(()=>s.stats().sessions===0);assert.equal(s.stats().quarantinedResources,0);}finally{assert.deepEqual(await s.close(),{forced:false});}
});
test('restored authorization does not clear revoked blocked-read quarantine',async()=>{
 let allowed=true;const s=createHealthService({...openHapticsServerModule(serverConfig(options('read-hang',{timeoutMs:600,closeTimeoutMs:80}))),authorize:a=>allowed?grant(a):null});try{const a=await list(s);await call(s,a.id,{operation:'start',deviceId:'device'});const pending=call(s,a.id,{operation:'read',deviceId:'device',metric:'activity'}),rejected=assert.rejects(pending,{code:'unauthorized'});await delay(40);allowed=false;await rejected;await until(()=>s.stats().quarantinedResources===1);allowed=true;const b=await list(s,'viewer');await assert.rejects(call(s,b.id,{operation:'start',deviceId:'device'},'viewer'),{code:'busy'});}finally{assert.deepEqual(await s.close(),{forced:true});}
});
test('missing interpreter,monitor or SDK confirms pre-open failure without quarantine',async()=>{
 for(const extra of [{pythonExecutable:resolve('missing-python.exe')},{bridgeLibraryPath:resolve('missing-monitor.dll')},{libraryPath:resolve('missing-sdk.dll')}]){const s=createHealthService({...openHapticsServerModule(serverConfig(options('normal',extra))),authorize:grant});try{const a=await list(s);assert.equal((await call(s,a.id,{operation:'start',deviceId:'device'})).value.status,'source-error');await call(s,a.id,{operation:'disconnect',deviceId:'device'});assert.equal(s.stats().quarantinedResources,0);}finally{assert.deepEqual(await s.close(),{forced:false});}}
});
test('acknowledged serial-mismatch cleanup permits later reservation release',async()=>{
 const s=createHealthService({...openHapticsServerModule(serverConfig(options('normal',{selection:{configName:'normal',serialNumber:new Uint8Array([1])}}))),authorize:grant});try{const a=await list(s);assert.equal((await call(s,a.id,{operation:'start',deviceId:'device'})).value.status,'source-error');await call(s,a.id,{operation:'disconnect',deviceId:'device'});assert.equal(s.stats().quarantinedResources,0);}finally{assert.deepEqual(await s.close(),{forced:false});}
});
for(const mode of ['force-stuck','init-hang'])test('uncertain '+mode+' startup retains serial quarantine after process exit',async()=>{
 const s=createHealthService({...openHapticsServerModule(serverConfig(options(mode,{timeoutMs:600,closeTimeoutMs:80}))),authorize:grant});try{const a=await list(s);await assert.rejects(call(s,a.id,{operation:'start',deviceId:'device'}),{code:'source'});await until(()=>s.stats().quarantinedResources===1);const b=await list(s,'viewer');await assert.rejects(call(s,b.id,{operation:'start',deviceId:'device'},'viewer'),{code:'busy'});}finally{assert.deepEqual(await s.close(),{forced:true});}
});
for(const mode of ['close-force-error','close-error','crash'])test('uncertain '+mode+' cleanup cannot release a resource merely because the child exited',async()=>{
 const s=createHealthService({...openHapticsServerModule(serverConfig(options(mode))),authorize:grant});try{const a=await list(s);await call(s,a.id,{operation:'start',deviceId:'device'});if(mode==='crash')assert.equal((await call(s,a.id,{operation:'read',deviceId:'device',metric:'activity'})).value.status,'source-error');if(mode==='close-force-error')await call(s,a.id,{operation:'read',deviceId:'device',metric:'activity'});await assert.rejects(call(s,a.id,{operation:'disconnect',deviceId:'device'}),{code:'source'});await until(()=>s.stats().quarantinedResources===1);const b=await list(s,'viewer');await assert.rejects(call(s,b.id,{operation:'start',deviceId:'device'},'viewer'),{code:'busy'});}finally{assert.deepEqual(await s.close(),{forced:true});}
});
test('rejected native frame retains diagnostics and allows release only with acknowledged cleanup',async()=>{
 const s=createHealthService({...openHapticsServerModule(serverConfig(options('no-callback'))),authorize:grant});try{const a=await list(s);await call(s,a.id,{operation:'start',deviceId:'device'});assert.equal((await call(s,a.id,{operation:'read',deviceId:'device',metric:'activity'})).value.status,'source-error');let status;await until(async()=>{status=(await call(s,a.id,{operation:'command',deviceId:'device',command:'status'})).value;return status.data.cleanup!==null;});assert.equal(status.data.cleanup.frameFailure.callbackCount,0);assert.equal(status.data.cleanup.forced,false);await call(s,a.id,{operation:'disconnect',deviceId:'device'});assert.equal(s.stats().quarantinedResources,0);}finally{assert.deepEqual(await s.close(),{forced:false});}
});
