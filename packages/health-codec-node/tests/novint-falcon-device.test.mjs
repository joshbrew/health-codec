import {test} from 'node:test';import assert from 'node:assert/strict';import {resolve} from 'node:path';import {Worker} from 'node:worker_threads';
import {novintFalconDevice} from '../src/novint-falcon-device.mjs';import {createNovintFalcon} from '../src/novint-falcon.mjs';
import {createHealthApi,consumeHealthStream} from 'health-codec/api';
import {options as d2xx} from './novint-falcon-test-runtime.mjs';import {options as usb} from './novint-falcon-libusb-test-runtime.mjs';
const pause=ms=>new Promise(r=>setTimeout(r,ms));async function until(fn){for(let i=0;i<200;i++){if(fn())return;await pause(10);}throw Error('condition timeout');}
function clean(r,backend){assert.equal(r.forced,false);assert.equal(r.processExited,true);assert.equal(r.zeroWriteCompleted,true);assert.equal(r.physicalStopAcknowledged,false);if(backend==='libusb-1.0'){assert.equal(r.interfaceReleased,true);assert.equal(r.handleCloseReturned,true);assert.equal(r.nativeCloseAcknowledged,false);}else{assert.equal(r.handleClosed,true);assert.equal(r.closeStatus,0);}}
function fixture(t,options,mode='normal',extra={},config={}){const definition=novintFalconDevice(options(mode,extra)),api=createHealthApi({board:definition},config);t.after(()=>api.close());return {definition,api};}
for(const [label,options] of [['D2XX',d2xx],['USB',usb]]){
 const backend=options().backend;
 test(label+':registration is inert;setup retains startup without an extra common read or callback',async t=>{
  let n=0;const f=fixture(t,options,'normal',{onObservation:()=>n++}),native=createNovintFalcon(options());await native.ready;await native.close();
  const d=await f.api.start('board');assert.deepEqual(d.capabilities().read.slice().sort(),['activity','profile']);assert.deepEqual(d.capabilities().stream,['activity']);assert.deepEqual(f.definition.api.stats(),{pulls:0,emptyPulls:0,ignored:0,delivered:0});const p=await d.getProfile();assert.equal(p.data.profile.backend,backend);assert.equal(p.data.profile.startup.exchange,1);assert.equal(n,0);assert.equal((await d.command('status')).data.observations,0);const r=await d.getActivity();assert.equal(r.raw.sequence,1);assert.equal(r.raw.reading.exchange,2);assert.equal(n,1);await d.disconnect();clean(f.definition.api.lastCloseResult,backend);
 });
 test(label+':activity preserves every frame,count,button and raw packet with no invented source clock',async t=>{
  const f=fixture(t,options,'multiple'),d=await f.api.start('board'),r=await d.getActivity();assert.equal(r.status,'ok');assert.equal(r.raw.backend,backend);assert.equal(r.data.activity.frames.length,2);assert.equal(r.data.activity,r.raw.activity);assert.equal(r.data.activity.frames,r.raw.reading.frames);assert.deepEqual(r.data.activity.frames.map(v=>v.encoders),[[-32768,2,32767],[-32768,1002,32767]]);assert.equal(r.data.activity.frames[0].buttons.plus,true);assert.equal(r.data.activity.frames[0].homingMask,7);assert.equal(r.data.activity.frames[0].raw[14],0);assert.equal('timeMs' in r.raw,false);assert.equal('clock' in r.raw,false);assert.ok(Number.isFinite(r.receivedTimeMs));if(backend==='libusb-1.0'){assert.deepEqual(r.raw.reading.raw.transfers[1].statusBytes,new Uint8Array([0x12,0x34]));}else assert.equal(r.raw.reading.raw.chunks[0][14],0);
 });
 test(label+':unsupported force,torque,events and vital signs do not manufacture calibrated data',async t=>{
  const f=fixture(t,options),d=await f.api.start('board');for(const fn of ['getForce','getTorque','getEvents','getEeg','getHeartRate'])assert.equal((await d[fn]()).status,'unsupported');assert.equal(f.definition.api.stats().pulls,0);assert.equal((await d.getActivity()).status,'ok');
 });
 test(label+':stream holds consumer credit without polling;return keeps the native owner available',async t=>{
  const f=fixture(t,options),d=await f.api.start('board'),it=d.stream('activity');assert.equal((await it.next()).value.raw.reading.exchange,2);await pause(80);assert.equal((await d.command('status')).data.observations,1);assert.equal((await d.getProfile()).data.profile.startup.exchange,1);const other=await d.getActivity();assert.equal(other.status,'source-error');assert.equal(other.code,'busy');await it.return();assert.equal(d.api.connection().closed,false);assert.equal((await d.getActivity()).raw.reading.exchange,3);
 });
 test(label+':consumer callback is awaited and false stops only the stream',async t=>{
  const f=fixture(t,options),d=await f.api.start('board');let count=0;const result=await consumeHealthStream(d.stream('activity'),async r=>{assert.equal(r.status,'ok');assert.equal(r.raw.sequence,++count);await pause(5);return count!==3;});assert.deepEqual(result,{readings:3,reason:'stopped'});assert.equal(d.api.connection().closed,false);assert.equal((await d.getActivity()).raw.sequence,4);
 });
 test(label+':one observer per batch is awaited;status and profile cross held callback credit',async t=>{
  let release,seen;const f=fixture(t,options,'multiple',{onObservation:(r,c)=>{seen={r,c};return new Promise(resolve=>{release=resolve;});}}),d=await f.api.start('board'),pending=d.getActivity();await until(()=>seen);const status=await d.command('status');assert.equal(status.data.observations,1);assert.equal(status.data.callbacks,0);assert.equal(seen.r.activity.frames.length,2);assert.equal(seen.c.signal.aborted,false);assert.equal((await d.getProfile()).status,'ok');release();const r=await pending;assert.equal(r.raw,seen.r);assert.equal((await d.command('status')).data.callbacks,1);
 });
 test(label+':throwing and rejecting observers retire the owner with sanitized failure and original cleanup',async t=>{
  for(const onObservation of [()=>{throw Error('private callback');},async()=>{throw Error('private callback');}]){const f=fixture(t,options,'normal',{onObservation}),d=await f.api.start('board'),r=await d.getActivity();assert.equal(r.status,'source-error');assert.equal(JSON.stringify(r).includes('private callback'),false);await until(()=>f.definition.api.lastCloseResult);assert.equal(f.definition.api.lastFailure,'callback');assert.equal(f.definition.api.stats().delivered,0);clean(f.definition.api.lastCloseResult,backend);await f.api.close();}
 });
 test(label+':disconnect cancels a callback that never settles',async t=>{
  let context;const f=fixture(t,options,'normal',{onObservation:(_,c)=>{context=c;return new Promise(()=>{});}}),d=await f.api.start('board'),pending=d.getActivity();await until(()=>context);await d.disconnect();assert.equal((await pending).status,'closed');assert.equal(context.signal.aborted,true);clean(f.definition.api.lastCloseResult,backend);assert.equal(f.definition.api.stats().delivered,0);
 });
 test(label+':read abort reaches the observer signal and actual native exit',async t=>{
  let context;const f=fixture(t,options,'normal',{onObservation:(_,c)=>{context=c;return new Promise(()=>{});}}),d=await f.api.start('board'),a=new AbortController(),pending=d.getActivity({signal:a.signal});await until(()=>context);a.abort();assert.equal((await pending).status,'aborted');await until(()=>f.definition.api.lastCloseResult);assert.equal(context.signal.aborted,true);clean(f.definition.api.lastCloseResult,backend);
 });
 test(label+':idle lease cancels an unresolved observer without a polling heartbeat or extra read',async t=>{
  const f=fixture(t,options,'normal',{leaseMs:1000,onObservation:()=>new Promise(()=>{})}),d=await f.api.start('board'),r=await d.getActivity();assert.equal(r.status,'source-error');await until(()=>f.definition.api.lastCloseResult);clean(f.definition.api.lastCloseResult,backend);assert.equal(f.definition.api.stats().pulls,1);assert.equal(f.definition.api.stats().delivered,0);assert.equal((await d.command('status')).data.native.lastFailure,'deadline');
 });
 test(label+':startup metadata and status snapshots cannot retarget a later setup',async t=>{
  const f=fixture(t,options),d=await f.api.start('board'),p=await d.getProfile(),status=await d.command('status');p.data.profile.startup.frames[0].raw[0]=0;if(backend==='libusb-1.0'){p.data.profile.selection.serialDescriptor[2]=0;status.data.selection.portNumbers[0]=255;}else{p.data.profile.selection.serialNumber[0]=0;status.data.selection.serialNumber[0]=0;}assert.equal((await d.getProfile()).data.profile.startup.frames[0].raw[0],60);await d.disconnect();const next=await f.api.start('board');assert.equal((await next.getActivity()).raw.sequence,1);
 });
 test(label+':setup accepts only a startup signal and detaches it after readiness',async t=>{
  const f=fixture(t,options);for(const setup of [{libraryPath:resolve('other.dll')},{selection:{}},{backend:'other'},{mode:'force'}])await assert.rejects(f.api.start('board',setup));assert.equal(f.definition.api.lastCloseResult,undefined);const a=new AbortController(),d=await f.api.start('board',{signal:a.signal});a.abort();assert.equal((await d.getActivity()).status,'ok');
 });
 test(label+':native .api retains selected tools and direct reads bypass common callback counters',async t=>{
  let n=0;const f=fixture(t,options,'normal',{onObservation:()=>{n++;}}),d=await f.api.start('board'),native=d.api.connection();if(backend==='libusb-1.0')assert.equal((await native.api.libusb_get_device_descriptor()).descriptor.vendorId,0x403);else assert.equal((await native.api.FT_GetDeviceInfo()).id,0x0403cb48);assert.equal((await native.read()).exchange,2);assert.equal(f.definition.api.stats().pulls,0);assert.equal(n,0);assert.equal((await d.getActivity()).raw.reading.exchange,3);assert.equal(n,1);
 });
 test(label+':host lifetime abort retires an idle owner and retains cleanup without a common read',async t=>{
  const a=new AbortController(),f=fixture(t,options,'normal',{signal:a.signal}),d=await f.api.start('board');a.abort();await until(()=>f.definition.api.lastCloseResult);clean(f.definition.api.lastCloseResult,backend);assert.throws(()=>d.api.connection(),{code:'closed'});assert.equal((await d.command('status')).data.closed,true);assert.equal(f.definition.api.stats().pulls,0);
 });
 test(label+':native startup failure keeps partial-packet diagnostics and cleanup for the failed setup',async t=>{
  const f=fixture(t,options,'malformed');await assert.rejects(f.api.start('board'));clean(f.definition.api.lastCloseResult,backend);assert.equal(f.definition.api.lastFailure,'format');assert.equal(f.definition.api.lastCloseResult.failure.code,'format');
 });
 test(label+':native response timeout retains the failure trace without a stale reading or observer call',async t=>{
  let calls=0;const f=fixture(t,options,'read-no-reply',{exchangeTimeoutMs:100,onObservation:()=>{calls++;}}),d=await f.api.start('board'),r=await d.getActivity();assert.equal(r.status,'source-error');assert.equal(r.code,'deadline');await until(()=>f.definition.api.lastCloseResult);const close=f.definition.api.lastCloseResult;clean(close,backend);assert.equal(close.failure.code,'deadline');assert.equal(calls,0);assert.equal(f.definition.api.stats().delivered,0);if(backend==='libusb-1.0')assert.ok(close.failure.exchange.transfers.length);else assert.deepEqual(close.failure.exchange.chunks,[]);
 });
 test(label+':unsolicited idle exit leaves status and cleanup accessible without polling a common read',async t=>{
  const f=fixture(t,options,'normal',{leaseMs:1000}),d=await f.api.start('board');await until(()=>f.definition.api.lastCloseResult);clean(f.definition.api.lastCloseResult,backend);const status=await d.command('status');assert.equal(status.data.closed,true);assert.equal(status.data.native.lastFailure,'deadline');assert.equal(f.definition.api.stats().pulls,0);assert.equal((await d.getActivity()).status,'source-error');
 });
 test(label+':blocked native read ends through common deadlines with honest exit uncertainty',async t=>{
  const f=fixture(t,options,'read-hang',{timeoutMs:600,exchangeTimeoutMs:100,closeTimeoutMs:100},{timeoutMs:2000}),d=await f.api.start('board'),r=await d.getActivity();assert.equal(r.status,'source-error');assert.equal(r.code,'deadline');await until(()=>f.definition.api.lastCloseResult);assert.equal(f.definition.api.lastCloseResult.forced,true);assert.equal(f.definition.api.lastCloseResult.processExited,true);await assert.rejects(d.disconnect(),{code:'source-error'});
 });
 test(label+':startup abort awaits actual exit instead of reporting ready from a blocked initializer',async t=>{
  const f=fixture(t,options,'init-hang',{closeTimeoutMs:100}),a=new AbortController(),pending=f.api.start('board',{signal:a.signal});await pause(200);a.abort();await assert.rejects(pending);await until(()=>f.definition.api.lastCloseResult);assert.equal(f.definition.api.lastCloseResult.forced,true);assert.equal(f.definition.api.lastCloseResult.processExited,true);
 });
 test(label+':coordinator deadline cancels a held callback and preserves native cleanup',async t=>{
  const f=fixture(t,options,'normal',{onObservation:()=>new Promise(()=>{})},{timeoutMs:700}),d=await f.api.start('board');assert.equal((await d.getActivity()).status,'deadline');await f.api.close();clean(f.definition.api.lastCloseResult,backend);
 });
 test(label+':failed native cleanup rejects common disconnect and cannot be hidden by editing a snapshot',async t=>{
  const f=fixture(t,options,backend==='libusb-1.0'?'release-error':'close-error'),d=await f.api.start('board');await assert.rejects(d.disconnect(),{code:'source-error'});const receipt=f.definition.api.lastCloseResult;assert.equal(receipt.forced,true);assert.equal(receipt.processExited,true);receipt.forced=false;assert.equal(f.definition.api.lastCloseResult.forced,true);
 });
 test(label+':actual Node module worker owns common reads,stream callbacks and native cleanup',async()=>{
  const w=new Worker(new URL('./novint-falcon-device-worker.mjs',import.meta.url),{workerData:options()});let message;w.once('message',m=>{message=m;});await new Promise((res,rej)=>{w.once('error',rej);w.once('exit',n=>n===0?res():rej(Error('worker exit '+n)));});assert.equal(message.ok,true,message.error);assert.equal(message.result.commonSetupProfileAndGetters,true);assert.equal(message.result.awaitedObservationPerBatch,true);assert.equal(message.result.vendorLibraryLoaded,false);
 });
}
test('native options and observer are snapshotted without invoking accessor properties',async t=>{
 let touched=false;const o=d2xx();Object.defineProperty(o,'onObservation',{enumerable:true,get(){touched=true;return ()=>{};}});assert.throws(()=>novintFalconDevice(o));assert.equal(touched,false);assert.throws(()=>novintFalconDevice(d2xx('normal',{onObservation:true})));const original=d2xx(),definition=novintFalconDevice(original);original.selection.serialNumber[0]=0;const api=createHealthApi({board:definition});t.after(()=>api.close());const d=await api.start('board');assert.equal((await d.getActivity()).status,'ok');
});
