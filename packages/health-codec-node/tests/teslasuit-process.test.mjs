import test from 'node:test';
import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {fork} from 'node:child_process';
import {createTeslasuitProcessHost} from 'health-codec-node/teslasuit/process';
import {teslasuitServerModule} from 'health-codec-node/teslasuit/server';
import {createHealthService} from 'health-codec-node/server';
import {encodeHealthWire,decodeHealthWire} from 'health-codec/rpc/wire';
import {enabled,backend,request,serverConfig,selected,clean,until,serverProof} from './teslasuit-process-proof.mjs';
const native={skip:!enabled};
const callbacks={push:async()=>{},fail(){}};
const auth=token=>({token,transport:'test'}),grant=subject=>({subject,targetUserId:'participant',deviceIds:['suit']});
async function call(s,id,command,subject='owner'){const r=await s.request(auth(subject),id,command);return{id:r.sessionId,...decodeHealthWire(r.bytes)};}
async function ready(s,subject='owner'){const r=await call(s,undefined,{operation:'list'},subject);assert.equal((await call(s,r.id,{operation:'start',deviceId:'suit'},subject)).value.status,'ready');return r.id;}
const service=(name='auto',authorize=({token})=>grant(token))=>createHealthService({...teslasuitServerModule(serverConfig(name)),authorize,timeoutMs:10000,maxPending:1});

test('process/server entries are inert,copied and reject accessor/code/output/config ambiguity',()=>{
 const c=backend(),host=createTeslasuitProcessHost(c);assert.equal(host.api.stats().opened,0);assert.equal(host.api.transport,'forked-sdk');assert.equal('ts_initialize'in host.api,false);
 let getters=0;assert.throws(()=>createTeslasuitProcessHost({get sdk(){getters++;return{};}}));assert.equal(getters,0);
 for(const extra of [{providerModule:'file:///arbitrary.mjs'},{output:{}},{host:{...c.host,onDiagnostic(){}}},{maxPendingBytes:1},{startupTimeoutMs:0},{sdk:{...c.sdk,libraryPath:'relative'}}])assert.throws(()=>createTeslasuitProcessHost({...c,...extra}),{code:'input'});
 const config=serverConfig(),module=teslasuitServerModule(config);config.selection.device.uuid.fill(255);assert.equal(decodeHealthWire(module.moduleUrl.searchParams.get('config')).selection.device.uuid[0],0);assert.equal(module.resourceKeys.suit,'teslasuit:synthetic-sdk-domain');
 for(const extra of [{audience:[]},{audience:[{subject:'owner'}]},{output:{}},{device:{host:{}}},{device:{closeTimeoutMs:100}},{commands:['output']}])assert.throws(()=>teslasuitServerModule({...serverConfig(),...extra}));
});

test('exact subject AND target checked before any child import/start',async()=>{
 const m=await import(teslasuitServerModule(serverConfig()).moduleUrl.href);
 for(const context of [{subject:'stranger',targetUserId:'participant'},{subject:'owner',targetUserId:'other'}])await assert.rejects(m.createDevices(context),/audience is not authorized/);
});

test('main-thread common getters preserve uint64 and clean process exit permits reopen',native,async()=>{
 const {api,host,definition}=selected();try{
  const d=await api.start('suit'),value=await d.getPpg();assert.equal(value.status,'ok');assert.equal(value.raw.kind,'rawPpg');assert.equal(value.raw.data.nodes[0].green_data.value[1],18446744073709551615n);assert.equal(typeof value.raw.callbackReceivedMonotonicNs,'bigint');assert.equal('handle'in d.api.connection(),false);
  await api.close();clean(host.api.lastCloseResult);assert.equal(definition.api.lastCloseResult.forced,false);assert.equal(host.api.stats().owned,false);
  const next=await host.open(request(),callbacks,new AbortController().signal);clean(await next.close());assert.equal(host.api.stats().opened,2);
 }finally{await api.close();}
});

test('all nine callback families preserve independent clocks,typed arrays,and IEEE values',native,async()=>{
 const r=request();r.streams={mocapSensors:'owned',mocapSkeleton:'owned',ppg:'owned',hrv:'owned',rawPpg:'owned',emg:'owned',bia:'attached',currentFeedback:'attached',forcePositions:'owned'};
 const host=createTeslasuitProcessHost(backend()),seen=new Map();let failure;
 const c=await host.open(r,{push:async e=>{seen.set(e.kind,e);},fail:e=>{failure=e;}},new AbortController().signal);
 try{await until(()=>seen.size>=9);assert.equal(failure,undefined);for(const [kind,e]of seen){assert.equal(typeof e.receivedMonotonicNs,'bigint',kind);assert.equal(typeof e.callbackReceivedMonotonicNs,'bigint',kind);assert.ok(e.receivedMonotonicNs>=e.callbackReceivedMonotonicNs);}
 assert.equal(seen.get('rawPpg').data.nodes[0].green_data.value[1],18446744073709551615n);assert.equal(seen.get('emg').data.nodes[0].channels[0].channel_data.value[0],-9223372036854775808n);
 assert.equal(Object.is(seen.get('mocapSensors').data.sensors[0].sensor.value.accel.x,-0),true);
 }finally{clean(await c.close());}
});

test('reserved native status bypasses held data,coalesces and reports bounded drops',native,async()=>{
 const host=createTeslasuitProcessHost(backend());let release,entered=false;
 const c=await host.open(request(),{push:async()=>{entered=true;await new Promise(r=>{release=r;});},fail(){}},new AbortController().signal);
 try{await until(()=>entered);await delay(150);const a=c.inspect(),b=c.inspect();assert.equal(a,b);const status=await a;assert.equal(status.phase,'running');assert.equal(status.output,null);assert.equal(status.stream.inFlight,true);assert.ok(status.stream.queuedFrames<=4);await delay(400);assert.ok((await c.inspect()).stream.droppedCapacity>0);
 }finally{clean(await c.close());release?.();}
});

test('terminal event crosses held ordinary delivery and retains original detach',native,async()=>{
 const host=createTeslasuitProcessHost(backend('terminal'));let release;const seen=[];
 const c=await host.open(request(),{push:async e=>{seen.push(e);if(e.kind!=='deviceEvent'||e.data.event===1)await new Promise(r=>{release=r;});},fail(){}},new AbortController().signal);
 try{await until(()=>seen.some(e=>e.kind==='deviceEvent'&&e.data.event===2));assert.equal(host.api.stats().terminalEvents,1);await until(()=>c.closed);}
 finally{clean(await c.close());release?.();}
});

test('aborted input never forks,concurrent owner denied,abort closes acquired owner',native,async()=>{
 const host=createTeslasuitProcessHost(backend()),aborted=new AbortController();aborted.abort();await assert.rejects(host.open(request(),callbacks,aborted.signal),{code:'aborted'});assert.equal(host.api.stats().opened,0);
 const controller=new AbortController(),c=await host.open(request(),callbacks,controller.signal);await assert.rejects(host.open(request(),callbacks,new AbortController().signal),{code:'ownership'});controller.abort();await until(()=>c.closed);clean(await c.close());
});

test('hash rejection before owner acquisition exits cleanly without pretending an SDK receipt',native,async()=>{
 const config=backend();config.sdk.librarySha256='0'.repeat(64);const host=createTeslasuitProcessHost(config);let failure;
 await assert.rejects(host.open(request(),callbacks,new AbortController().signal),e=>{failure=e;return e.code==='hash';});assert.equal(failure.closeResult.forced,false);assert.equal(failure.closeResult.process.exited,true);assert.equal(failure.closeResult.process.native,null);assert.equal(host.api.stats().owned,false);
});

test('bad native owned stop still quarantines after exit0',native,async()=>{
 const r=request();r.streams={ppg:'owned'};const host=createTeslasuitProcessHost(backend('badstop')),c=await host.open(r,callbacks,new AbortController().signal),receipt=await c.close();assert.equal(receipt.forced,true);assert.equal(receipt.process.exited,true);assert.equal(receipt.process.exitCode,0);assert.equal(receipt.streams[0].ownedStreamingStopped,false);await assert.rejects(host.open(r,callbacks,new AbortController().signal),{code:'ownership'});
});

test('startup deadline and forced kill never claim clean release',native,async()=>{
 const host=createTeslasuitProcessHost(backend('slow',{startupTimeoutMs:120,closeTimeoutMs:100}));let failure;
 await assert.rejects(host.open(request(),callbacks,new AbortController().signal),e=>{failure=e;return e.code==='deadline';});assert.equal(failure.closeResult.forced,true);assert.equal(host.api.stats().owned,true);
});

test('service ownership releases only after confirmed exit and excludes other subjects',native,async()=>{
 const s=service();try{const a=await ready(s),b=await call(s,undefined,{operation:'list'},'other');await assert.rejects(call(s,b.id,{operation:'start',deviceId:'suit'},'other'),{code:'busy'});assert.equal((await call(s,a,{operation:'disconnect',deviceId:'suit'})).ok,true);assert.equal((await call(s,b.id,{operation:'start',deviceId:'suit'},'other')).value.status,'ready');}finally{assert.equal((await s.close()).forced,false);}
});

test('service preserves bad-stop quarantine across replacement subjects',native,async()=>{
 const c=serverConfig('badstop');c.streams={ppg:'owned'};const s=createHealthService({...teslasuitServerModule(c),authorize:({token})=>grant(token),timeoutMs:10000});
 try{const id=await ready(s);await assert.rejects(call(s,id,{operation:'disconnect',deviceId:'suit'}),{code:'source'});await until(()=>s.stats().quarantinedResources===1);const b=await call(s,undefined,{operation:'list'},'other');await assert.rejects(call(s,b.id,{operation:'start',deviceId:'suit'},'other'),{code:'busy'});}finally{assert.equal((await s.close()).forced,true);}
});

test('server live authorization prevents egress after revocation',native,async()=>{
 let checking=false,checks=0;const s=service('auto',()=>!checking||++checks===1?grant('owner'):null);try{const id=await ready(s);checking=true;await assert.rejects(call(s,id,{operation:'read',deviceId:'suit',metric:'ppg'}),{code:'unauthorized'});assert.ok(checks>=2);}finally{assert.equal((await s.close()).forced,false);}
});

test('abort during late native initialize awaits completion before owned cleanup',native,async()=>{
 const host=createTeslasuitProcessHost(backend('slow')),controller=new AbortController(),opening=host.open(request(),callbacks,controller.signal);await delay(300);controller.abort();let failure;
 await assert.rejects(opening,e=>{failure=e;return e.code==='aborted';});assert.equal(failure.closeResult.forced,false);assert.equal(failure.closeResult.process.exited,true);assert.equal(failure.closeResult.process.native.sdkReleased,true);assert.equal(failure.closeResult.process.native.handleId,null);
});
for(const socket of [false,true])test('actual '+(socket?'socket':'HTTP')+' workers bootstrap fixed read-only SDK child',native,()=>serverProof(socket));

for(const scenario of ['parentDisconnect','outputRpc'])test('stock runner '+scenario+' closes without actuator dispatch',native,async()=>{
 const child=fork(new URL('../src/integrations/teslasuit/process-child.mjs',import.meta.url),[],{execArgv:[],windowsHide:true,serialization:'advanced',stdio:['ignore','ignore','pipe','ipc']}),runId='12345678-1234-1234-1234-123456789012';let closed,stderr='';child.stderr.on('data',bytes=>{stderr=(stderr+bytes).slice(-2000);});
 const exit=new Promise((resolve,reject)=>{child.once('error',reject);child.once('exit',(code,signal)=>resolve({code,signal}));});
 const timer=setTimeout(()=>child.kill(),10000);
 try{
  const ready=new Promise((resolve,reject)=>{child.once('exit',code=>reject(Error('Runner exited before ready: '+code+' '+stderr)));child.on('message',m=>{if(m.type==='ready')resolve();if(m.type==='closed')closed=decodeHealthWire(m.bytes);if(m.type==='failed'&&scenario==='parentDisconnect')reject(Error('startup '+JSON.stringify(decodeHealthWire(m.bytes))));});});
  child.send({type:'open',bytes:encodeHealthWire({runId,config:backend(),request:request()})});await ready;
  if(scenario==='parentDisconnect')child.disconnect();else child.send({type:'ts_haptic_play_playable',runId,args:[1]});
  assert.deepEqual(await exit,{code:0,signal:null});if(closed){assert.equal(closed.native.owner.output,null);assert.equal(closed.native.sdkReleased,true);}
 }finally{clearTimeout(timer);if(child.exitCode===null)child.kill();}
});
