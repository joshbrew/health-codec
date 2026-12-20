import {test} from 'node:test';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {Worker} from 'node:worker_threads';
import {forceDimensionDevice} from '../src/force-dimension-device.mjs';
import {createForceDimension} from '../src/force-dimension.mjs';
import {createHealthApi,consumeHealthStream} from 'health-codec/api';
import {pythonPath} from './plux-test-runtime.mjs';
const operations=['dhdGetPosition','dhdGetOrientationFrame','dhdGetForce','dhdGetForceAndTorque','dhdGetStatus'];
const options=(mode='normal',extra={})=>({pythonExecutable:pythonPath,libraryPath:resolve(mode+'.dll'),bridgePath:fileURLToPath(new URL('./force_dimension_fixture.py',import.meta.url)),selection:{index:1,serialNumber:65535,systemType:104},mode:'brake-monitor',operations,timeoutMs:2000,closeTimeoutMs:1000,...extra});
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn){for(let i=0;i<100;i++){if(fn())return;await pause(10);}throw Error('condition timeout');}
function clean(r){assert.equal(r.forced,false);assert.equal(r.processExited,true);assert.equal(r.stopAcknowledged,true);assert.equal(r.handleClosed,true);}
async function fixture(t,mode='normal',extra={},config={}){
 const definition=forceDimensionDevice(options(mode,extra)),api=createHealthApi({board:definition},config);t.after(()=>api.close());return {definition,api};
}
test('inert registration reserves nothing;common start pins identity and does not prime a native reading',async t=>{
 const f=await fixture(t);const raw=createForceDimension(options());await raw.ready;await raw.close();
 const d=await f.api.start('board');assert.deepEqual(d.capabilities().read.slice().sort(),['activity','force','profile','torque']);assert.deepEqual(d.capabilities().stream.slice().sort(),['activity','force','torque']);assert.deepEqual(f.definition.api.stats(),{pulls:0,emptyPulls:0,ignored:0,delivered:0});
 const profile=await d.getProfile();assert.equal(profile.status,'ok');assert.equal(profile.data.profile.serialNumber,65535);assert.equal((await d.command('status')).data.observations,0);await f.api.close();clean(f.definition.api.lastCloseResult);
});
test('activity retains each native operation and return discriminant alongside original raw receipts',async t=>{
 const f=await fixture(t),d=await f.api.start('board'),r=await d.getActivity();assert.equal(r.status,'ok');assert.deepEqual(Object.keys(r.data.activity),operations);assert.equal(r.raw.metric,'activity');assert.equal(r.raw.sequence,1);assert.equal(r.raw.readings,r.data.activity);assert.ok(Object.is(r.data.activity.dhdGetPosition.outputs.px,-0));assert.ok(Object.is(r.data.activity.dhdGetOrientationFrame.outputs.matrix[0][1],-0));assert.equal(r.data.activity.dhdGetStatus.outputs.status[14],6);assert.equal(r.raw.readings.dhdGetPosition.raw.fixture.nativeThreadCount,1);assert.equal(Object.hasOwn(r.raw,'timeMs'),false);assert.ok(Number.isFinite(r.receivedTimeMs));await f.api.close();clean(f.definition.api.lastCloseResult);
});
test('force/torque select only relevant native calls without dropping combined native fields',async t=>{
 const f=await fixture(t),d=await f.api.start('board'),force=await d.getForce();assert.equal(force.status,'ok');assert.deepEqual(Object.keys(force.data.force),['dhdGetForce','dhdGetForceAndTorque']);assert.equal(force.raw.metric,'force');assert.equal(force.data.force.dhdGetForceAndTorque.kind,'success');assert.equal(force.data.force.dhdGetForceAndTorque.outputs.tz,5);
 const torque=await d.getTorque();assert.deepEqual(Object.keys(torque.data.torque),['dhdGetForceAndTorque']);assert.equal(torque.raw.sequence,2);assert.ok(Object.is(torque.data.torque.dhdGetForceAndTorque.outputs.fx,-0));const calls=torque.raw.readings.dhdGetForceAndTorque.raw.fixture.calls;assert.deepEqual(calls.slice(-3),['dhdGetForce','dhdGetForceAndTorque','dhdGetForceAndTorque']);await f.api.close();
});
test('default native selection exposes activity/profile but no invented force/torque or health measurements',async t=>{
 const f=await fixture(t,'normal',{operations:undefined}),d=await f.api.start('board');assert.deepEqual(d.capabilities().read.slice().sort(),['activity','profile']);assert.equal((await d.getForce()).status,'unsupported');assert.equal((await d.getTorque()).status,'unsupported');assert.equal((await d.getEeg()).status,'unsupported');assert.deepEqual(Object.keys((await d.getActivity()).data.activity),['dhdGetPosition','dhdGetStatus']);
});
test('pure force selection has a force route without a torque route',async t=>{
 const f=await fixture(t,'normal',{operations:['dhdGetForce']}),d=await f.api.start('board');assert.deepEqual(d.capabilities().read.slice().sort(),['activity','force','profile']);assert.equal((await d.getTorque()).status,'unsupported');assert.equal((await d.getForce()).data.force.dhdGetForce.kind,'success');
});
test('native error and unrecognized returns stay visible data rather than becoming fabricated measurements',async t=>{
 for(const mode of ['read-error','unexpected-return','cached']){
  const f=await fixture(t,mode),d=await f.api.start('board'),r=await d.getActivity();assert.equal(r.status,'ok');const p=r.data.activity.dhdGetPosition;assert.equal(p.kind,mode==='read-error'?'error':mode==='cached'?'success':'unrecognized');if(mode==='read-error'){assert.equal(p.raw.error.code,7);assert.equal(Object.hasOwn(p,'outputs'),false);}if(mode==='cached'){assert.equal(p.cached,true);assert.equal(r.data.activity.dhdGetForce.kind,'unrecognized');}await f.api.close();clean(f.definition.api.lastCloseResult);
 }
});
test('stream return releases its reader without disconnecting or prefetching while a frame is held',async t=>{
 const f=await fixture(t,'normal',{operations:['dhdGetPosition']}),d=await f.api.start('board'),stream=d.stream('activity');const a=await stream.next();const count=a.value.data.activity.dhdGetPosition.raw.fixture.nativeReads;await pause(100);assert.equal((await d.command('status')).data.observations,1);await stream.return();assert.equal(d.api.connection().closed,false);const b=await d.getActivity();assert.equal(b.data.activity.dhdGetPosition.raw.fixture.nativeReads,count+1);await f.api.close();clean(f.definition.api.lastCloseResult);
});
test('one common reader credit prevents concurrent activity/force streams while allowing profile/status access',async t=>{
 const f=await fixture(t),d=await f.api.start('board'),it=d.stream('activity');await it.next();const blocked=await d.getForce();assert.equal(blocked.status,'source-error');assert.equal(blocked.code,'busy');assert.equal((await d.getProfile()).status,'ok');assert.equal((await d.command('status')).status,'ok');await it.return();assert.equal((await d.getForce()).status,'ok');
});
test('callback is awaited exactly once per batch and reserved status crosses a held callback',async t=>{
 let release,entered=false,seen;
 const f=await fixture(t,'normal',{onObservation:(r,c)=>{entered=true;seen={r,c};return new Promise(resolve=>{release=resolve;});}}),d=await f.api.start('board'),pending=d.getForce();await until(()=>entered);const status=await d.command('status');assert.equal(status.status,'ok');assert.equal(status.data.observations,1);assert.equal(status.data.callbacks,0);assert.equal(seen.c.signal.aborted,false);assert.equal(seen.r.metric,'force');assert.deepEqual(Object.keys(seen.r.readings),['dhdGetForce','dhdGetForceAndTorque']);release();const r=await pending;assert.equal(r.status,'ok');assert.equal(r.raw,seen.r);assert.equal((await d.command('status')).data.callbacks,1);
});
test('callback exceptions are sanitized,retire ownership and retain original cleanup receipt',async t=>{
 const f=await fixture(t,'normal',{onObservation(){throw Error('private application failure');}}),d=await f.api.start('board'),r=await d.getActivity();assert.equal(r.status,'source-error');assert.equal(JSON.stringify(r).includes('private application'),false);await until(()=>f.definition.api.lastCloseResult!==undefined);assert.equal(f.definition.api.lastFailure,'callback');clean(f.definition.api.lastCloseResult);
});
test('native SDK errors are delivered to callbacks once without a silent discard/retry loop',async t=>{
 let count=0;const f=await fixture(t,'read-error',{operations:['dhdGetPosition'],onObservation:r=>{count++;assert.equal(r.readings.dhdGetPosition.kind,'error');}}),d=await f.api.start('board');assert.equal(count,0);assert.equal((await d.getActivity()).status,'ok');assert.equal(count,1);assert.deepEqual(f.definition.api.stats(),{pulls:1,emptyPulls:0,ignored:0,delivered:1});
});
test('abort releases an uncooperative hook and closes native resources without waiting for that callback',async t=>{
 let entered=false;const f=await fixture(t,'normal',{onObservation(){entered=true;return new Promise(()=>{});}}),d=await f.api.start('board'),controller=new AbortController(),pending=d.getActivity({signal:controller.signal});await until(()=>entered);controller.abort();assert.equal((await pending).status,'aborted');await f.api.close();clean(f.definition.api.lastCloseResult);
});
test('idle native lease also releases a held callback without inventing a delivered sample',async t=>{
 const f=await fixture(t,'normal',{leaseMs:1000,onObservation:()=>new Promise(()=>{})}),d=await f.api.start('board'),r=await d.getActivity();assert.equal(r.status,'source-error');await until(()=>f.definition.api.lastCloseResult!==undefined);clean(f.definition.api.lastCloseResult);assert.equal(f.definition.api.stats().delivered,0);assert.equal((await d.command('status')).data.callbacks,0);
});
test('coordinator deadline cancels held callback,with no extra native pull or unbounded cleanup wait',async t=>{
 const f=await fixture(t,'normal',{onObservation:()=>new Promise(()=>{})},{timeoutMs:1500}),d=await f.api.start('board'),r=await d.getActivity();assert.equal(r.status,'deadline');await f.api.close();clean(f.definition.api.lastCloseResult);assert.equal(f.definition.api.stats().pulls,1);
});
test('consumeHealthStream awaits each application callback and false stops only that consumer',async t=>{
 const f=await fixture(t,'normal',{operations:['dhdGetPosition']}),d=await f.api.start('board');let count=0,last=0;
 const r=await consumeHealthStream(d.stream('activity'),async reading=>{assert.equal(reading.status,'ok');assert.equal(reading.raw.sequence,++count);const n=reading.data.activity.dhdGetPosition.raw.fixture.nativeReads;assert.equal(n,last+1);last=n;await pause(10);if(count===3)return false;});assert.deepEqual(r,{readings:3,reason:'stopped'});assert.equal(d.api.connection().closed,false);assert.equal((await d.getActivity()).raw.sequence,4);
});
test('native .api keeps selected tools and batch access without erasing concrete native outputs',async t=>{
 const f=await fixture(t),d=await f.api.start('board'),native=d.api.connection();const r=await native.api.dhdGetPosition();assert.equal(r.kind,'success');assert.ok(Object.is(r.outputs.px,-0));assert.equal(f.definition.api.stats().pulls,0);assert.equal((await native.readBatch(['dhdGetForce']))[0].operation,'dhdGetForce');
});
test('common profile owns its startup snapshot independently of the exposed native ready result',async t=>{
 const f=await fixture(t),d=await f.api.start('board'),metadata=await d.api.connection().ready;metadata.serialNumber=123;metadata.status[14]=99;metadata.systemName[0]=0;const r=await d.getProfile();assert.equal(r.data.profile.serialNumber,65535);assert.equal(r.data.profile.status[14],6);assert.notEqual(r.data.profile.systemName[0],0);
});
test('setup cannot retarget executable/library/identity/read selection and setup signals detach after readiness',async t=>{
 const f=await fixture(t);await assert.rejects(f.api.start('board',{libraryPath:resolve('other.dll')}));assert.equal(f.definition.api.lastCloseResult,undefined);const controller=new AbortController(),d=await f.api.start('board',{signal:controller.signal});controller.abort();assert.equal((await d.getActivity()).status,'ok');await f.api.close();clean(f.definition.api.lastCloseResult);
});
test('native option and callback snapshots reject accessors and ignore later caller mutations',async t=>{
 let touched=0;const o=options();Object.defineProperty(o,'onObservation',{enumerable:true,get(){touched++;return ()=>{};}});assert.throws(()=>forceDimensionDevice(o));assert.equal(touched,0);assert.throws(()=>forceDimensionDevice(options('normal',{onObservation:true})));
 const original=options('normal',{operations:['dhdGetPosition']});const definition=forceDimensionDevice(original);original.selection.serialNumber=3;original.operations.push('dhdGetForce');const api=createHealthApi({board:definition});t.after(()=>api.close());const d=await api.start('board');assert.deepEqual(Object.keys((await d.getActivity()).data.activity),['dhdGetPosition']);
});
test('failed native startup retains its own stop/close report and permits a clean new setup',async t=>{
 const f=await fixture(t,'wrong-serial');await assert.rejects(f.api.start('board'));clean(f.definition.api.lastCloseResult);assert.equal(f.definition.api.lastFailure,'ownership');
 const next=forceDimensionDevice(options());const api=createHealthApi({board:next});t.after(()=>api.close());await api.start('board');await api.close();clean(next.api.lastCloseResult);
});
test('startup abort closes a still-starting process and retains forced cleanup evidence',async t=>{
 const f=await fixture(t,'init-hang',{closeTimeoutMs:80});const controller=new AbortController(),pending=f.api.start('board',{signal:controller.signal});await pause(40);controller.abort();await assert.rejects(pending);await until(()=>f.definition.api.lastCloseResult!==undefined);assert.equal(f.definition.api.lastCloseResult.forced,true);assert.equal(f.definition.api.lastCloseResult.processExited,true);
});
test('unsolicited idle exit is observed without polling and preserves native cleanup acknowledgements',async t=>{
 const f=await fixture(t,'normal',{leaseMs:1000}),d=await f.api.start('board');await until(()=>f.definition.api.lastCloseResult!==undefined);clean(f.definition.api.lastCloseResult);assert.equal((await d.command('status')).data.native.lastFailure,'deadline');assert.equal((await d.getActivity()).status,'source-error');assert.equal(f.definition.api.stats().pulls,0);
});
test('host lifetime cancellation while idle retires the source and keeps its original cleanup receipt',async t=>{
 const controller=new AbortController(),f=await fixture(t,'normal',{signal:controller.signal}),d=await f.api.start('board');controller.abort();await until(()=>f.definition.api.lastCloseResult!==undefined);clean(f.definition.api.lastCloseResult);assert.throws(()=>d.api.connection(),{code:'closed'});assert.equal((await d.command('status')).data.closed,true);assert.equal(f.definition.api.stats().pulls,0);
});
test('native crash and forced close stay unconfirmed at the common disconnect boundary',async t=>{
 for(const mode of ['native-crash','close-error']){const f=await fixture(t,mode),d=await f.api.start('board');if(mode==='native-crash')assert.equal((await d.getActivity()).status,'source-error');await assert.rejects(d.disconnect(),{code:'source-error'});await until(()=>f.definition.api.lastCloseResult!==undefined);assert.equal(f.definition.api.lastCloseResult.forced,true);assert.equal(f.definition.api.lastCloseResult.processExited,true);assert.equal(f.definition.api.lastCloseResult.handleClosed,false);}
});
test('actual module worker runs common getters,batches,callbacks,stream stop and complete native cleanup',async()=>{
 const worker=new Worker(new URL('./force-dimension-device-worker.mjs',import.meta.url),{workerData:{pythonExecutable:pythonPath,bridgePath:options().bridgePath,libraryPath:resolve('normal.dll')}});
 let message;worker.once('message',m=>{message=m;});await new Promise((resolve,reject)=>{worker.once('error',reject);worker.once('exit',code=>code===0?resolve():reject(Error('worker exit '+code)));});assert.equal(message.ok,true,message.error);assert.equal(message.result.commonSetupProfileAndGetters,true);assert.equal(message.result.actualProcessExit,true);assert.equal(message.result.vendorSdkLoaded,false);
});
