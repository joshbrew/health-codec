import {test} from 'node:test';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {Worker} from 'node:worker_threads';
import {openHapticsDevice} from '../src/openhaptics-device.mjs';
import {createOpenHaptics} from '../src/openhaptics.mjs';
import {createHealthApi,consumeHealthStream} from 'health-codec/api';
import {openHapticsTestOptions as options,allOpenHapticsReads,commonReads} from './openhaptics-test-runtime.mjs';
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn){for(let i=0;i<200;i++){if(fn())return;await pause(10);}throw Error('condition timeout');}
function clean(r){assert.equal(r.forced,false);assert.equal(r.processExited,true);assert.equal(r.forceOffAcknowledged,true);assert.equal(r.handleClosed,true);assert.equal(r.errorsComplete,true);}
function fixture(t,mode='normal',extra={},config={}){const definition=openHapticsDevice(options(mode,extra)),api=createHealthApi({board:definition},config);t.after(()=>api.close());return {definition,api};}

test('registration is inert;start selects native formats and does not prime a frame',async t=>{
 const f=fixture(t),native=createOpenHaptics(options());await native.ready;await native.close();
 const d=await f.api.start('board');assert.deepEqual(d.capabilities().read.slice().sort(),['activity','force','profile','torque']);assert.deepEqual(d.capabilities().stream.slice().sort(),['activity','force','torque']);assert.deepEqual(f.definition.api.stats(),{pulls:0,emptyPulls:0,ignored:0,delivered:0});const p=await d.getProfile();assert.equal(p.status,'ok');assert.equal(p.data.profile.deviceHandle,7);assert.equal(p.data.profile.schedulerStarted,false);assert.equal((await d.command('status')).data.observations,0);const r=await d.getActivity();assert.equal(r.data.activity.HD_UPDATE_RATE.values[0],1);await f.api.close();clean(f.definition.api.lastCloseResult);
});
test('activity preserves all49 concrete native receipts in one frame without inferred sensor clocks',async t=>{
 const f=fixture(t,'normal',{reads:allOpenHapticsReads}),d=await f.api.start('board'),r=await d.getActivity();assert.equal(r.status,'ok');assert.deepEqual(Object.keys(r.data.activity),allOpenHapticsReads.map(p=>p.parameter));assert.equal(r.raw.readings,r.data.activity);assert.equal(r.raw.sequence,1);assert.equal(r.raw.metric,'activity');assert.ok(Object.is(r.data.activity.HD_CURRENT_POSITION.values[0],-0));assert.equal(r.data.activity.HD_CURRENT_ENCODER_VALUES.values[0],-2147483648n);assert.equal(r.data.activity.HD_UPDATE_RATE.values[0],1);assert.deepEqual(r.data.activity.HD_DEVICE_SERIAL_NUMBER.values,new Uint8Array([79,72,255]));assert.ok(Object.values(r.data.activity).every(v=>v.kind==='success'&&v.raw.nativeFrame.callbackCount===1));assert.equal(Object.hasOwn(r.raw,'timeMs'),false);assert.ok(Number.isFinite(r.receivedTimeMs));
});
test('force and torque getters select only their native command parameters',async t=>{
 const f=fixture(t),d=await f.api.start('board'),force=await d.getForce();assert.equal(force.status,'ok');assert.deepEqual(Object.keys(force.data.force),['HD_CURRENT_FORCE']);assert.ok(Object.is(force.data.force.HD_CURRENT_FORCE.values[0],-0));const torque=await d.getTorque();assert.deepEqual(Object.keys(torque.data.torque),['HD_CURRENT_TORQUE','HD_CURRENT_JOINT_TORQUE','HD_CURRENT_GIMBAL_TORQUE']);assert.equal(torque.raw.sequence,2);const activity=await d.getActivity();assert.equal(activity.data.activity.HD_UPDATE_RATE.values[0],3);
});
test('default selection exposes activity/profile only;predicted motor state is not a temperature sensor',async t=>{
 const f=fixture(t,'normal',{reads:undefined}),d=await f.api.start('board');assert.deepEqual(d.capabilities().read.slice().sort(),['activity','profile']);assert.equal((await d.getForce()).status,'unsupported');assert.equal((await d.getTorque()).status,'unsupported');assert.equal((await d.getTemperature()).status,'unsupported');assert.equal((await d.getEeg()).status,'unsupported');assert.deepEqual(Object.keys((await d.getActivity()).data.activity),['HD_CURRENT_POSITION']);
 const m=fixture(t,'normal',{reads:[{parameter:'HD_MOTOR_TEMPERATURE',accessor:'hdGetDoublev',count:3}]});await f.api.close();const md=await m.api.start('board');assert.equal((await md.getTemperature()).status,'unsupported');assert.equal((await md.getActivity()).data.activity.HD_MOTOR_TEMPERATURE.values.length,3);
});
test('force-only and torque-only selections advertise exactly their available getters',async t=>{
 for(const parameter of ['HD_CURRENT_FORCE','HD_CURRENT_JOINT_TORQUE']){const f=fixture(t,'normal',{reads:[{parameter,accessor:'hdGetDoublev',count:3}]}),d=await f.api.start('board');assert.deepEqual(d.capabilities().read.slice().sort(),parameter==='HD_CURRENT_FORCE'?['activity','force','profile']:['activity','profile','torque']);await f.api.close();}
});
test('getter errors stay local and reach observers without retries or invented values',async t=>{
 let count=0;const f=fixture(t,'read-error',{onObservation:r=>{count++;assert.equal(r.readings.HD_CURRENT_POSITION.kind,'error');assert.equal(r.readings.HD_CURRENT_FORCE.kind,'success');}}),d=await f.api.start('board'),r=await d.getActivity();assert.equal(r.status,'ok');assert.equal(count,1);const bad=r.data.activity.HD_CURRENT_POSITION;assert.equal(bad.values,undefined);assert.deepEqual(bad.errors.map(e=>e.hHD),[99,7]);assert.ok(Object.is(bad.raw.values[0],-0));assert.equal(f.definition.api.stats().pulls,1);await f.api.close();clean(f.definition.api.lastCloseResult);
});
test('frame-wide errors and incomplete drains remain explicit native receipt data',async t=>{
 for(const mode of ['end-error','overflow']){const f=fixture(t,mode),d=await f.api.start('board'),r=await d.getActivity();assert.equal(r.status,'ok');assert.ok(Object.values(r.data.activity).every(v=>v.kind===(mode==='overflow'?'incomplete':'error')));assert.equal(f.definition.api.stats().pulls,1);if(mode==='overflow'){assert.equal(r.data.activity.HD_CURRENT_POSITION.errors.length,64);await assert.rejects(d.disconnect());}else await f.api.close();}
});
test('stream yield/return holds reader credit without polling and keeps the native owner alive',async t=>{
 const f=fixture(t),d=await f.api.start('board'),it=d.stream('activity'),first=await it.next();assert.equal(first.value.data.activity.HD_UPDATE_RATE.values[0],1);await pause(100);assert.equal((await d.command('status')).data.observations,1);assert.equal((await d.getProfile()).status,'ok');const competing=await d.getForce();assert.equal(competing.status,'source-error');assert.equal(competing.code,'busy');await it.return();assert.equal(d.api.connection().closed,false);assert.equal((await d.getActivity()).data.activity.HD_UPDATE_RATE.values[0],2);
});
test('consumer callback is awaited;false stops only that stream and does not disconnect',async t=>{
 const f=fixture(t),d=await f.api.start('board');let n=0;const result=await consumeHealthStream(d.stream('activity'),async r=>{assert.equal(r.status,'ok');assert.equal(r.raw.sequence,++n);assert.equal(r.data.activity.HD_UPDATE_RATE.values[0],n);await pause(10);if(n===3)return false;});assert.deepEqual(result,{readings:3,reason:'stopped'});assert.equal(d.api.connection().closed,false);assert.equal((await d.getActivity()).raw.sequence,4);
});
test('onObservation is awaited once per native frame and status crosses held callback credit',async t=>{
 let release,entered=false,seen;const f=fixture(t,'normal',{onObservation:(r,c)=>{seen={r,c};entered=true;return new Promise(resolve=>{release=resolve;});}}),d=await f.api.start('board'),pending=d.getTorque();await until(()=>entered);const s=await d.command('status');assert.equal(s.data.observations,1);assert.equal(s.data.callbacks,0);assert.equal(seen.c.signal.aborted,false);assert.equal(seen.r.metric,'torque');assert.deepEqual(Object.keys(seen.r.readings),['HD_CURRENT_TORQUE','HD_CURRENT_JOINT_TORQUE','HD_CURRENT_GIMBAL_TORQUE']);release();const r=await pending;assert.equal(r.raw,seen.r);assert.equal((await d.command('status')).data.callbacks,1);
});
test('throwing/rejecting callbacks are sanitized,retire the source,and retain cleanup evidence',async t=>{
 for(const onObservation of [()=>{throw Error('private callback failure');},async()=>{throw Error('private callback failure');}]){const f=fixture(t,'normal',{onObservation}),d=await f.api.start('board'),r=await d.getActivity();assert.equal(r.status,'source-error');assert.equal(JSON.stringify(r).includes('private callback'),false);await until(()=>f.definition.api.lastCloseResult!==undefined);assert.equal(f.definition.api.lastFailure,'callback');assert.equal(f.definition.api.stats().delivered,0);clean(f.definition.api.lastCloseResult);await f.api.close();}
});
test('native idle lease cancels a callback that never settles without an extra pull',async t=>{
 const f=fixture(t,'normal',{leaseMs:1000,onObservation:()=>new Promise(()=>{})}),d=await f.api.start('board'),r=await d.getActivity();assert.equal(r.status,'source-error');await until(()=>f.definition.api.lastCloseResult!==undefined);clean(f.definition.api.lastCloseResult);assert.equal(f.definition.api.stats().pulls,1);assert.equal(f.definition.api.stats().delivered,0);assert.equal((await d.command('status')).data.callbacks,0);
});
test('coordinator deadline cancels a held callback and preserves acknowledged native cleanup',async t=>{
 const f=fixture(t,'normal',{onObservation:()=>new Promise(()=>{})},{timeoutMs:1200}),d=await f.api.start('board');assert.equal((await d.getActivity()).status,'deadline');await f.api.close();clean(f.definition.api.lastCloseResult);assert.equal(f.definition.api.stats().pulls,1);
});
test('read cancellation reaches the callback signal and closes its native owner',async t=>{
 let context;const f=fixture(t,'normal',{onObservation:(_,c)=>{context=c;return new Promise(()=>{});}}),d=await f.api.start('board'),abort=new AbortController(),pending=d.getActivity({signal:abort.signal});await until(()=>context!==undefined);abort.abort();assert.equal((await pending).status,'aborted');await until(()=>f.definition.api.lastCloseResult!==undefined);assert.equal(context.signal.aborted,true);clean(f.definition.api.lastCloseResult);assert.equal(f.definition.api.stats().pulls,1);
});
test('disconnect cancels an unresolved callback without waiting for application cooperation',async t=>{
 let context;const f=fixture(t,'normal',{onObservation:(_,c)=>{context=c;return new Promise(()=>{});}}),d=await f.api.start('board'),pending=d.getActivity();await until(()=>context!==undefined);await d.disconnect();assert.equal((await pending).status,'closed');assert.equal(context.signal.aborted,true);clean(f.definition.api.lastCloseResult);assert.equal(f.definition.api.stats().delivered,0);
});
test('a blocked native read times out through the common getter with actual-exit uncertainty',async t=>{
 const f=fixture(t,'read-hang',{timeoutMs:800,closeTimeoutMs:50},{timeoutMs:2500}),d=await f.api.start('board'),result=await d.getActivity();assert.equal(result.status,'source-error');assert.equal(result.code,'deadline');await until(()=>f.definition.api.lastCloseResult!==undefined);assert.equal(f.definition.api.lastCloseResult.forced,true);assert.equal(f.definition.api.lastCloseResult.processExited,true);assert.equal(f.definition.api.lastCloseResult.handleClosed,false);await assert.rejects(d.disconnect(),{code:'source-error'});
});
test('native .api retains exact selected getter tools and bypasses common callback counters',async t=>{
 let n=0;const f=fixture(t,'normal',{onObservation:()=>{n++;}}),d=await f.api.start('board'),native=d.api.connection();const p=await native.api.hdGetDoublev('HD_CURRENT_POSITION'),e=await native.api.hdGetLongv('HD_CURRENT_ENCODER_VALUES');assert.equal(p.kind,'success');assert.equal(e.values[0],-2147483648n);assert.equal(f.definition.api.stats().pulls,0);assert.equal(n,0);assert.equal((await native.readBatch(['HD_UPDATE_RATE']))[0].values[0],3);
});
test('startup profile and status own their snapshots and cannot change a later setup',async t=>{
 const f=fixture(t),d=await f.api.start('board'),native=await d.api.connection().ready;native.serialNumber[0]=0;native.sdkVersionString[0]=0;native.reads[0].count=16;const p=await d.getProfile();assert.deepEqual(p.data.profile.serialNumber,new Uint8Array([79,72,255]));p.data.profile.serialNumber[0]=1;const status=await d.command('status');status.data.selection.serialNumber[0]=1;status.data.selection.configName='wrong';status.data.reads[0].count=16;assert.equal((await d.getActivity()).status,'ok');await d.disconnect();const again=await f.api.start('board');assert.deepEqual((await again.getProfile()).data.profile.serialNumber,new Uint8Array([79,72,255]));assert.equal((await again.getActivity()).raw.sequence,1);
});
test('setup cannot replace pinned backend,serial,mode,accessors or buffers',async t=>{
 const f=fixture(t);for(const setup of [{libraryPath:resolve('other.dll')},{selection:{configName:'other',serialNumber:new Uint8Array([1])}},{mode:'servo'},{reads:[]}]){await assert.rejects(f.api.start('board',setup));assert.equal(f.definition.api.lastCloseResult,undefined);}const signal=new AbortController(),d=await f.api.start('board',{signal:signal.signal});signal.abort();assert.equal((await d.getActivity()).status,'ok');
});
test('native options and observers are snapshotted without invoking getters',async t=>{
 let touched=false;const o=options();Object.defineProperty(o,'onObservation',{enumerable:true,get(){touched=true;return ()=>{};}});assert.throws(()=>openHapticsDevice(o));assert.equal(touched,false);assert.throws(()=>openHapticsDevice(options('normal',{onObservation:true})));const original=options('normal',{reads:[{parameter:'HD_CURRENT_POSITION',accessor:'hdGetDoublev',count:3}]});const definition=openHapticsDevice(original);original.selection.serialNumber[0]=0;original.reads[0].count=16;const api=createHealthApi({board:definition});t.after(()=>api.close());const d=await api.start('board');assert.deepEqual(Object.keys((await d.getActivity()).data.activity),['HD_CURRENT_POSITION']);
});
test('serial mismatch at startup retains acknowledged cleanup and releases native ownership',async t=>{
 const f=fixture(t,'normal',{selection:{configName:'normal',serialNumber:new Uint8Array([1])}});await assert.rejects(f.api.start('board'));clean(f.definition.api.lastCloseResult);assert.equal(f.definition.api.lastFailure,'ownership');const next=fixture(t);await next.api.start('board');
});
test('startup cancellation waits for blocked native process exit without inventing an acknowledgement',async t=>{
 const f=fixture(t,'init-hang',{closeTimeoutMs:70}),a=new AbortController(),pending=f.api.start('board',{signal:a.signal});await pause(180);a.abort();await assert.rejects(pending);await until(()=>f.definition.api.lastCloseResult!==undefined);assert.equal(f.definition.api.lastCloseResult.forced,true);assert.equal(f.definition.api.lastCloseResult.processExited,true);assert.equal(f.definition.api.lastCloseResult.handleClosed,false);
});
test('unsolicited idle exit needs no polling and keeps original native cleanup evidence',async t=>{
 const f=fixture(t,'normal',{leaseMs:1000}),d=await f.api.start('board');await until(()=>f.definition.api.lastCloseResult!==undefined);clean(f.definition.api.lastCloseResult);const status=await d.command('status');assert.equal(status.data.native.lastFailure,'deadline');assert.equal(status.data.closed,true);assert.equal((await d.getActivity()).status,'source-error');assert.equal(f.definition.api.stats().pulls,0);
});
test('host lifetime cancellation while idle retires native ownership',async t=>{
 const a=new AbortController(),f=fixture(t,'normal',{signal:a.signal}),d=await f.api.start('board');a.abort();await until(()=>f.definition.api.lastCloseResult!==undefined);clean(f.definition.api.lastCloseResult);assert.throws(()=>d.api.connection(),{code:'closed'});assert.equal((await d.command('status')).data.closed,true);
});
test('crash or failed native cleanup rejects common disconnect and preserves uncertainty',async t=>{
 for(const mode of ['crash','close-error','close-force-error']){const f=fixture(t,mode),d=await f.api.start('board');if(mode!=='close-error')assert.equal((await d.getActivity()).status,mode==='crash'?'source-error':'ok');await assert.rejects(d.disconnect(),{code:'source-error'});assert.equal(f.definition.api.lastCloseResult.forced,true);assert.equal(f.definition.api.lastCloseResult.processExited,true);const copy=f.definition.api.lastCloseResult;copy.forced=false;assert.equal(f.definition.api.lastCloseResult.forced,true);}
});
test('rejected native frame proof remains available after common source failure',async t=>{
 const f=fixture(t,'no-callback'),d=await f.api.start('board');assert.equal((await d.getActivity()).status,'source-error');await until(()=>f.definition.api.lastCloseResult!==undefined);const r=f.definition.api.lastCloseResult;assert.equal(r.frameFailure.callbackCount,0);assert.equal(r.frameFailure.frameEntered,false);clean(r);
});
test('actual module worker uses common getters,streams,callbacks and complete native cleanup',async()=>{
 const worker=new Worker(new URL('./openhaptics-device-worker.mjs',import.meta.url),{workerData:options('threaded')});let message;worker.once('message',m=>{message=m;});await new Promise((resolve,reject)=>{worker.once('error',reject);worker.once('exit',code=>code===0?resolve():reject(Error('worker exit '+code)));});assert.equal(message.ok,true,message.error);assert.equal(message.result.commonSetupProfileAndGetters,true);assert.equal(message.result.compiledNativeCallback,true);assert.equal(message.result.vendorSdkLoaded,false);
});
