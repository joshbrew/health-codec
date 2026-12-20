import {test} from 'node:test';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
import {Worker} from 'node:worker_threads';
import {encodeHealthWire} from 'health-codec/rpc/wire';
import {createForceDimension,ForceDimensionHostError} from '../src/force-dimension.mjs';
import {forceDimensionReads} from 'health-codec/local/force-dimension';
import {pythonPath} from './plux-test-runtime.mjs';
import {closeOwnedNativeSessions} from '../src/native/lifecycle.mjs';
const bridgePath=fileURLToPath(new URL('./force_dimension_fixture.py',import.meta.url));
const operations=Object.keys(forceDimensionReads).filter(n=>n.startsWith('dhd'));
const options=(mode='normal',extra={})=>({pythonExecutable:pythonPath,libraryPath:resolve(mode+'.dll'),bridgePath,selection:{index:1,serialNumber:65535,systemType:104},mode:'brake-monitor',operations,timeoutMs:2000,closeTimeoutMs:1000,...extra});
const pause=ms=>new Promise(r=>setTimeout(r,ms));
const code=c=>e=>e.code===c;
test('selected monitoring uses a real isolated process,exact ABI,identity,capabilities and explicit IDs',async()=>{
 const c=createForceDimension(options());
 try{
  const m=await c.ready;assert.deepEqual(m.sdkVersion,[3,17,7,12]);assert.equal(m.deviceId,7);assert.equal(m.serialNumber,65535);assert.equal(m.capabilities.wrist,true);assert.equal(m.status[5],0);assert.equal(m.status[6],1);assert.equal(m.status[14],6);assert.equal(m.systemName.at(-1),255);
  const r=await c.api.dhdGetPosition();assert.equal(r.kind,'success');assert.ok(Object.is(r.outputs.px,-0));assert.equal(r.raw.fixture.nativeThreadCount,1);assert.ok(r.raw.fixture.calls.includes('dhdStop'));assert.ok(!r.raw.fixture.calls.some(n=>/SetForce|EnableForce|Reset|drd/.test(n)));
  m.status[0]=100;assert.equal(c.metadata().status[0],1);const report=await c.close();assert.deepEqual(report,{forced:false,processExited:true,noHandleOpened:false,stopAcknowledged:true,handleClosed:true,stopResult:0,closeResult:0});assert.deepEqual(await c.close(),report);assert.equal(c.stats().leaseHeld,false);assert.equal(c.stats().receiveBufferBytes,0);
 }finally{await c.close();}
});
test('all21 selected DHD native readers preserve their expected typed fields and matrix layout',async()=>{
 const c=createForceDimension(options());try{await c.ready;const rows=await c.readBatch(operations);assert.equal(rows.length,21);for(let i=0;i<rows.length;i++){assert.equal(rows[i].operation,operations[i]);assert.equal(rows[i].kind,'success');assert.deepEqual(Object.keys(rows[i].outputs),Object.keys(forceDimensionReads[operations[i]].fields));}const m=rows.find(r=>r.operation==='dhdGetOrientationFrame');assert.ok(Object.is(m.outputs.matrix[0][1],-0));}finally{await c.close();}
});
test('native reads are demand-driven and not prefetched or polled while the consumer is idle',async()=>{
 const c=createForceDimension(options());try{await c.ready;const a=await c.read('dhdGetPosition');await pause(120);const b=await c.read('dhdGetPosition');assert.equal(b.raw.fixture.nativeReads,a.raw.fixture.nativeReads+1);assert.equal(b.raw.fixture.calls.length,a.raw.fixture.calls.length+1);}finally{await c.close();}
});
test('only selected operations are bound and named API methods reflect the chosen subset',async()=>{
 const o=options('normal',{operations:['dhdGetPosition']});const c=createForceDimension(o);o.operations.push('dhdGetForce');o.selection.serialNumber=123;try{await c.ready;assert.deepEqual(Object.keys(c.api),['dhdGetPosition']);await assert.rejects(c.read('dhdGetForce'),code('unsupported'));await assert.rejects(c.read('drdGetVelocity'),code('input'));assert.equal(c.closed,false);assert.equal((await c.api.dhdGetPosition()).kind,'success');}finally{await c.close();}
});
test('cached success and unexpected/error native results retain exact per-operation semantics',async()=>{
 for(const mode of ['cached','read-error','unexpected-return']){const c=createForceDimension(options(mode));try{await c.ready;const r=await c.read('dhdGetPosition');assert.equal(r.result,mode==='cached'?1:mode==='read-error'?-1:2);assert.equal(r.kind,mode==='cached'?'success':mode==='read-error'?'error':'unrecognized');if(r.kind==='success')assert.equal(r.cached,true);else{assert.equal(Object.hasOwn(r,'outputs'),false);assert.equal(Object.hasOwn(r.raw,'outputs'),mode!=='read-error'&&mode!=='unexpected-return');}if(mode==='read-error'){assert.equal(r.raw.error.code,7);assert.equal(r.raw.error.message.at(-1),255);const calls=r.raw.fixture.calls;assert.deepEqual(calls.slice(-3),['dhdGetPosition','dhdErrorGetLast','dhdErrorGetStr']);}}finally{await c.close();}}
});
for(const [mode,expected] of [['wrong-version','backend-version'],['missing-symbol','backend-version'],['wrong-serial','ownership'],['unavailable','ownership'],['borrowed','ownership'],['open-error','device'],['bad-id','backend-version'],['force-enabled','device'],['stop-error','device']])test('startup rejects '+mode+' and reports actual exit without borrowing a native handle',async()=>{
 const c=createForceDimension(options(mode));await assert.rejects(c.ready,code(expected));const r=await c.close();assert.equal(r.processExited,true);assert.equal(c.stats().leaseHeld,false);if(['wrong-version','missing-symbol','borrowed','unavailable','open-error'].includes(mode)){assert.equal(r.noHandleOpened,true);assert.equal(r.forced,false);assert.equal(r.stopAcknowledged,false);}if(mode==='bad-id'){assert.equal(r.noHandleOpened,false);assert.equal(r.forced,true);assert.equal(r.handleClosed,false);}if(mode==='open-error')assert.equal((await c.close()).processExited,true);
});
test('stop failure does not skip closing the handle,and close failures remain explicit',async()=>{
 for(const mode of ['close-stop-error','close-error']){const c=createForceDimension(options(mode));await c.ready;const r=await c.close();assert.equal(r.forced,true);assert.equal(r.processExited,true);if(mode==='close-stop-error'){assert.equal(r.stopResult,-1);assert.equal(r.stopAcknowledged,false);assert.equal(r.handleClosed,true);assert.equal(r.stopError.code,7);}else{assert.equal(r.stopAcknowledged,true);assert.equal(r.handleClosed,false);assert.equal(r.closeResult,-1);}}
});
test('same serial is reserved during startup and released only after actual child exit',async()=>{
 const c=createForceDimension(options());assert.throws(()=>createForceDimension(options()),code('ownership'));await c.ready;const p=c.close();assert.throws(()=>createForceDimension(options()),code('ownership'));await p;const next=createForceDimension(options());try{await next.ready;}finally{await next.close();}
});
test('one pending request rejects competing work locally without closing a healthy session',async()=>{
 const c=createForceDimension(options('read-slow'));try{await c.ready;const p=c.read('dhdGetPosition');await pause(20);await assert.rejects(c.read('dhdGetPosition'),code('busy'));await p;assert.equal(c.closed,false);}finally{await c.close();}
});
for(const [mode,expected] of [['nan','format'],['bad-device','ownership'],['wrong-size','format']])test('invalid read '+mode+' terminates the process and retires its reservation',async()=>{
 const c=createForceDimension(options(mode));await c.ready;await assert.rejects(c.read(mode==='nan'?'dhdGetForce':'dhdGetPosition'),code(expected));await c.close();assert.equal(c.stats().processExited,true);assert.equal(c.stats().leaseHeld,false);
});
test('invalid startup metadata triggers cleanup instead of accepting a retargeted serial',async()=>{
 const c=createForceDimension(options('bad-metadata'));await assert.rejects(c.ready,code('metadata'));const r=await c.close();assert.equal(r.handleClosed,true);assert.equal(r.processExited,true);
});
test('native process crash cannot manufacture a successful stop/close acknowledgement',async()=>{
 const c=createForceDimension(options('native-crash'));await c.ready;await assert.rejects(c.read('dhdGetPosition'),code('backend'));const r=await c.close();assert.equal(r.forced,true);assert.equal(r.processExited,true);assert.equal(r.stopAcknowledged,false);assert.equal(r.handleClosed,false);assert.equal(c.stats().leaseHeld,false);
});
test('deadlines and abort reject blocked work;forced process exit never invents native acknowledgements',async()=>{
 for(const mode of ['init-hang','read-hang','close-hang']){
  const c=createForceDimension(options(mode,{timeoutMs:300,closeTimeoutMs:50}));
  if(mode==='init-hang')await assert.rejects(c.ready,code('deadline'));else{await c.ready;if(mode==='read-hang')await assert.rejects(c.read('dhdGetPosition'),code('deadline'));}
  const r=await c.close();assert.equal(r.forced,true);assert.equal(r.stopAcknowledged,false);assert.equal(r.processExited,true);assert.equal(c.stats().leaseHeld,false);
 }
 const abort=new AbortController();const c=createForceDimension(options('read-hang',{signal:abort.signal,closeTimeoutMs:50}));await c.ready;const p=c.read('dhdGetPosition');await pause(20);abort.abort();await assert.rejects(p,code('aborted'));assert.equal((await c.close()).forced,true);
});
test('idle lease closes the native host with stop/close acknowledgements without polling',async()=>{
 const c=createForceDimension(options('normal',{leaseMs:1000}));await c.ready;await pause(1200);const r=await c.close();assert.equal(r.forced,false);assert.equal(r.stopAcknowledged,true);assert.equal(r.handleClosed,true);assert.equal(c.stats().processExited,true);
});
test('parent EOF during blocked initialization self-terminates the native host without relying on a Node kill',async()=>{
 const child=spawn(pythonPath,['-I','-u','-B',bridgePath],{windowsHide:true,stdio:['pipe','ignore','ignore']});
 const body=Buffer.from(encodeHealthWire({id:1,method:'init',args:{libraryPath:resolve('init-hang.dll'),selection:{index:1,serialNumber:65535},mode:'brake-monitor',operations:['dhdGetPosition'],leaseMs:60000,closeTimeoutMs:80}})),head=Buffer.alloc(4);head.writeUInt32LE(body.length);
 const exit=new Promise((resolve,reject)=>{child.once('error',reject);child.once('close',(code,signal)=>resolve({code,signal}));});
 child.stdin.on('error',()=>{});child.stdin.end(Buffer.concat([head,body]));
 let timer;try{const r=await Promise.race([exit,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('orphan native host')),2000);})]);assert.equal(r.code,1);assert.equal(r.signal,null);}finally{clearTimeout(timer);if(child.exitCode===null)child.kill('SIGKILL');}
});
test('idle cleanup stuck in the SDK is terminated by its own watchdog and remains unconfirmed',async()=>{
 const c=createForceDimension(options('close-hang',{leaseMs:1000,closeTimeoutMs:80}));await c.ready;await pause(1300);const r=await c.close();assert.equal(r.forced,true);assert.equal(r.processExited,true);assert.equal(r.stopAcknowledged,false);assert.equal(r.handleClosed,false);
});
test('native stdout diagnostics cannot corrupt the framed data channel',async()=>{
 const c=createForceDimension(options('printf'));try{await c.ready;assert.equal((await c.read('dhdGetPosition')).kind,'success');assert.ok(c.stats().stderrBytes>0);}finally{await c.close();}
});
test('worker-native cleanup waits for actual exit and preserves unconfirmed shutdown failures',async()=>{
 const normal=createForceDimension(options());await normal.ready;await closeOwnedNativeSessions();assert.equal(normal.stats().processExited,true);assert.equal((await normal.close()).forced,false);
 const blocked=createForceDimension(options('init-hang',{closeTimeoutMs:50}));const failure=assert.rejects(blocked.ready,code('closed'));await assert.rejects(closeOwnedNativeSessions(),/Native cleanup unconfirmed/);await failure;assert.equal(blocked.stats().processExited,true);assert.equal(blocked.stats().leaseHeld,false);
});
test('actual module worker runs the complete selected monitoring lifecycle without loading a vendor SDK',async()=>{
 const worker=new Worker(new URL('./force-dimension-worker.mjs',import.meta.url),{workerData:{pythonExecutable:pythonPath,bridgePath,libraryPath:resolve('normal.dll')}});
 let message;worker.once('message',m=>{message=m;});await new Promise((resolve,reject)=>{worker.once('error',reject);worker.once('exit',code=>code===0?resolve():reject(Error('worker exit '+code)));});assert.equal(message.ok,true,message.error);assert.equal(message.result.actualProcessExit,true);assert.equal(message.result.vendorSdkLoaded,false);
});
test('invalid options/accessors are rejected before acquiring any native reservation',async()=>{
 for(const extra of [{mode:'force'},{pythonExecutable:'python'},{libraryPath:'relative.dll'},{operations:[]},{operations:['dhdSetForce']},{operations:['dhdGetPosition','dhdGetPosition']},{selection:{index:1,serialNumber:65536}},{selection:{index:128,serialNumber:65535}},{timeoutMs:0},{extra:true},{signal:{aborted:false}}])assert.throws(()=>createForceDimension(options('normal',extra)),ForceDimensionHostError);
 let called=0;const o=options();Object.defineProperty(o,'libraryPath',{enumerable:true,get(){called++;return 'x';}});assert.throws(()=>createForceDimension(o),code('input'));assert.equal(called,0);
 const a=new AbortController();a.abort();assert.throws(()=>createForceDimension(options('normal',{signal:a.signal})),code('aborted'));
});
test('default host fails clearly for an absent SDK or interpreter without installing a backend',async()=>{
 for(const extra of [{bridgePath:undefined},{pythonExecutable:resolve('missing-python.exe')}]){const c=createForceDimension(options('missing-library',extra));await assert.rejects(c.ready,code('backend-missing'));const r=await c.close();assert.equal(r.noHandleOpened,true);assert.equal(r.forced,false);assert.equal(r.stopAcknowledged,false);assert.equal(c.stats().leaseHeld,false);}
});
