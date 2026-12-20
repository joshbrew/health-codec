import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {Worker} from 'node:worker_threads';
import {ultraleapHapticsDevice} from '../src/ultraleap-haptics-device.mjs';import {createUltraleapHaptics} from '../src/ultraleap-haptics.mjs';
import {createHealthApi,consumeHealthStream} from 'health-codec/api';import {options} from './ultraleap-haptics-test-runtime.mjs';
const pause=ms=>new Promise(r=>setTimeout(r,ms));async function until(fn){for(let i=0;i<250;i++){if(fn())return;await pause(10);}throw Error('condition timeout');}
function clean(r){assert.equal(r.forced,false);assert.equal(r.handleClosed,true);assert.equal(r.contextClosed,true);assert.equal(r.nonemittingObserved,true);assert.equal(r.processExited,true);assert.equal(r.physicalStopAcknowledged,false);}
function fixture(t,mode='normal',extra={},config={}){const o=options(mode,extra),definition=ultraleapHapticsDevice(o),api=createHealthApi({board:definition},config);t.after(()=>api.close().catch(()=>{}));return {o,definition,api};}
test('registration is inert and common startup/profile/status do not prime or alter history',async t=>{
 let calls=0;const f=fixture(t,'common-start',{onObservation:()=>{calls++;}}),native=createUltraleapHaptics(options('common-start'));await native.ready;await native.close();
 const d=await f.api.start('board');assert.deepEqual(d.capabilities().read.slice().sort(),['activity','profile']);assert.deepEqual(d.capabilities().stream,['activity']);assert.equal((await d.getProfile()).data.profile.historyMaximum,8192n);assert.equal((await d.command('status')).data.observations,0);assert.equal(calls,0);assert.deepEqual(f.definition.api.stats(),{pulls:0,emptyPulls:0,ignored:0,delivered:0});
 const log=readFileSync(f.o.libraryPath+'.log','utf8');for(const op of ['peek\n','consume\n','clear\n','set-maximum\n'])assert.ok(!log.includes(op));const r=await d.getActivity();assert.equal(r.raw.sequence,1);assert.equal(r.raw.reading.sequence,1);assert.equal(calls,1);await d.disconnect();clean(f.definition.api.lastCloseResult);
});
test('activity shares exact oldest-first native points/raw bytes and retains unaligned time/NaN/-0',async t=>{
 const f=fixture(t),d=await f.api.start('board'),r=await d.getActivity();assert.equal(r.status,'ok');assert.equal(r.data.activity,r.raw.activity);assert.equal(r.data.activity.points,r.raw.reading.points);const p=r.data.activity.points[0];assert.equal(p.cp.x,1);assert.ok(Object.is(p.cp.y,-0));assert.ok(Number.isNaN(p.cp.z));assert.equal(p.time,100.25);assert.equal(p.raw.buffer,r.raw.reading.raw.buffer);assert.equal(new DataView(p.raw.buffer,p.raw.byteOffset).getUint32(8,true),0x7fc12345);assert.equal('timeMs'in r.raw,false);assert.equal('pressure'in r.data.activity,false);assert.ok(Number.isFinite(r.receivedTimeMs));
});
for(const historyMode of ['peek','consume'])test(historyMode+':common mode follows native history semantics without deduplication',async t=>{
 const f=fixture(t,'normal',{historyMode}),d=await f.api.start('board'),a=await d.getActivity(),b=await d.getActivity();assert.equal(a.raw.reading.method,'ulh_device_'+(historyMode==='consume'?'consume':'get')+'_control_point_history');assert.equal(a.data.activity.points[0].cp.x,1);assert.equal(b.data.activity.points[0].cp.x,historyMode==='consume'?3:1);assert.equal(b.raw.sequence,2);assert.equal(b.raw.reading.sequence,2);
});
test('empty native history is one successful empty observation rather than hidden polling',async t=>{
 let calls=0;const f=fixture(t,'empty',{onObservation:r=>{calls++;assert.deepEqual(r.activity.points,[]);}}),d=await f.api.start('board'),r=await d.getActivity();assert.equal(r.status,'ok');assert.deepEqual(r.data.activity.points,[]);assert.equal(r.raw.reading.writtenCount,0);assert.equal(r.raw.reading.raw.length,0);assert.equal(calls,1);assert.deepEqual(f.definition.api.stats(),{pulls:1,emptyPulls:0,ignored:0,delivered:1});
});
test('single4096-record batch keeps configured bounds and shared raw storage',async t=>{
 const f=fixture(t,'full-capacity',{historyCapacity:4096}),d=await f.api.start('board'),r=await d.getActivity();assert.equal(r.data.activity.points.length,4096);assert.equal(r.raw.reading.raw.length,4096*36);assert.equal(r.data.activity.points[4095].raw.buffer,r.raw.reading.raw.buffer);
});
test('huge SDK history maximum and zero update frequency stay exact profile metadata',async t=>{
 for(const [mode,key,expected] of [['huge-maximum','historyMaximum',0xffffffffffffffffn],['zero-frequency','controlPointUpdateFrequency',0]]){const f=fixture(t,mode),d=await f.api.start('board');assert.equal((await d.getProfile()).data.profile[key],expected);assert.equal((await d.getActivity()).raw.reading.requestedCount,8);await d.disconnect();}
});
test('unsupported physiological/pressure/force getters do not poll or fabricate measurements',async t=>{
 const f=fixture(t),d=await f.api.start('board');for(const fn of ['getForce','getEeg','getHeartRate','getSleep','getPpg'])assert.equal((await d[fn]()).status,'unsupported');assert.equal(f.definition.api.stats().pulls,0);
});
test('stream holds credit without prefetch;return keeps native owner usable',async t=>{
 const f=fixture(t,'common-credit'),d=await f.api.start('board'),it=d.stream('activity');assert.equal((await it.next()).value.raw.sequence,1);const log=readFileSync(f.o.libraryPath+'.log','utf8');await pause(80);assert.equal(readFileSync(f.o.libraryPath+'.log','utf8'),log);assert.equal((await d.getProfile()).status,'ok');assert.equal((await d.command('status')).data.observations,1);const r=await d.getActivity();assert.equal(r.status,'source-error');assert.equal(r.code,'busy');await it.return();assert.equal(d.api.connection().closed,false);assert.equal((await d.getActivity()).raw.sequence,2);
});
test('awaited consumer false ends only the stream and causes no extra read',async t=>{
 const f=fixture(t),d=await f.api.start('board');let count=0;const result=await consumeHealthStream(d.stream('activity'),async r=>{assert.equal(r.raw.sequence,++count);await pause(5);return count<3;});assert.deepEqual(result,{readings:3,reason:'stopped'});assert.equal(f.definition.api.stats().pulls,3);assert.equal(d.api.connection().closed,false);assert.equal((await d.getActivity()).raw.sequence,4);
});
test('observer is awaited once per batch;profile/status remain available and no payload clone is introduced',async t=>{
 let release,seen;const f=fixture(t,'normal',{onObservation:(r,c)=>{seen={r,c};return new Promise(res=>{release=res;});}}),d=await f.api.start('board'),pending=d.getActivity();await until(()=>seen);assert.equal(seen.r.activity.points.length,2);assert.equal((await d.command('status')).data.callbacks,0);assert.equal((await d.getProfile()).status,'ok');assert.equal(seen.c.signal.aborted,false);release();const r=await pending;assert.equal(r.raw,seen.r);assert.equal((await d.command('status')).data.callbacks,1);
});
test('throwing/rejecting observers retire source with sanitized errors and original cleanup',async t=>{
 for(const onObservation of [()=>{throw Error('private observer');},async()=>{throw Error('private observer');}]){const f=fixture(t,'normal',{onObservation}),d=await f.api.start('board'),r=await d.getActivity();assert.equal(r.status,'source-error');assert.equal(JSON.stringify(r).includes('private observer'),false);await until(()=>f.definition.api.lastCloseResult);assert.equal(f.definition.api.lastFailure,'callback');assert.equal(f.definition.api.stats().delivered,0);clean(f.definition.api.lastCloseResult);await f.api.close();}
});
test('disconnect cancels an observer which never settles',async t=>{
 let context;const f=fixture(t,'normal',{onObservation:(_,c)=>{context=c;return new Promise(()=>{});}}),d=await f.api.start('board'),p=d.getActivity();await until(()=>context);await d.disconnect();assert.equal((await p).status,'closed');assert.equal(context.signal.aborted,true);clean(f.definition.api.lastCloseResult);
});
test('read abort reaches observer signal and native actual exit',async t=>{
 let context;const f=fixture(t,'normal',{onObservation:(_,c)=>{context=c;return new Promise(()=>{});}}),d=await f.api.start('board'),a=new AbortController(),p=d.getActivity({signal:a.signal});await until(()=>context);a.abort();assert.equal((await p).status,'aborted');await until(()=>f.definition.api.lastCloseResult);assert.equal(context.signal.aborted,true);clean(f.definition.api.lastCloseResult);
});
test('idle lease cancels a held observer with no heartbeat or implicit keepalive',async t=>{
 const f=fixture(t,'normal',{leaseMs:1000,onObservation:()=>new Promise(()=>{})}),d=await f.api.start('board');assert.equal((await d.getActivity()).status,'source-error');await until(()=>f.definition.api.lastCloseResult);clean(f.definition.api.lastCloseResult);assert.equal(f.definition.api.stats().pulls,1);assert.equal(f.definition.api.stats().delivered,0);assert.equal((await d.command('status')).data.native.lastFailure,'deadline');
});
test('startup profile and status snapshots cannot retarget later setups or mutate native evidence',async t=>{
 const f=fixture(t),d=await f.api.start('board'),p=await d.getProfile(),s=await d.command('status');p.data.profile.identity.identifier[0]=0;p.data.profile.firmware.raw[0]=255;s.data.selection.identifier[0]=0;assert.equal((await d.getProfile()).data.profile.identity.identifier[0],85);assert.equal((await d.getProfile()).data.profile.firmware.raw[0],0);await d.disconnect();const next=await f.api.start('board');assert.equal((await next.getActivity()).raw.sequence,1);
});
test('setup pins configuration and detaches its startup-only signal after ready',async t=>{
 const f=fixture(t);for(const setup of [{libraryPath:'other'},{selection:{}},{historyMode:'consume'},{mode:'emitter'}])await assert.rejects(f.api.start('board',setup));assert.equal(f.definition.api.lastCloseResult,undefined);const a=new AbortController(),d=await f.api.start('board',{signal:a.signal});a.abort();assert.equal((await d.getActivity()).status,'ok');
});
test('typed native API remains available;direct reads bypass common observer counters',async t=>{
 let calls=0;const f=fixture(t,'normal',{onObservation:()=>{calls++;}}),d=await f.api.start('board'),native=d.api.connection();assert.equal((await native.api.ulh_get_version_info()).version.major_version,4);assert.equal((await native.api.ulh_device_consume_control_point_history(1)).sequence,1);assert.equal(f.definition.api.stats().pulls,0);assert.equal(calls,0);const r=await d.getActivity();assert.equal(r.raw.sequence,1);assert.equal(r.raw.reading.sequence,2);assert.equal(r.data.activity.points[0].cp.x,2);assert.equal(calls,1);assert.equal(native.api.ulh_device_hape_start,undefined);
});
test('host lifetime abort retires an idle owner without a common read',async t=>{
 const a=new AbortController(),f=fixture(t,'normal',{signal:a.signal}),d=await f.api.start('board');a.abort();await until(()=>f.definition.api.lastCloseResult);clean(f.definition.api.lastCloseResult);assert.throws(()=>d.api.connection(),{code:'closed'});assert.equal((await d.command('status')).data.closed,true);assert.equal(f.definition.api.stats().pulls,0);
});
test('reusing the lifetime signal for startup preserves cancellation after readiness',async t=>{
 const a=new AbortController(),f=fixture(t,'normal',{signal:a.signal}),d=await f.api.start('board',{signal:a.signal});a.abort();await until(()=>f.definition.api.lastCloseResult);clean(f.definition.api.lastCloseResult);assert.equal((await d.command('status')).data.closed,true);assert.equal(f.definition.api.stats().pulls,0);
});
test('unsolicited idle exit retains status and native cleanup without an extra read',async t=>{
 const f=fixture(t,'normal',{leaseMs:1000}),d=await f.api.start('board');await until(()=>f.definition.api.lastCloseResult);clean(f.definition.api.lastCloseResult);assert.equal((await d.command('status')).data.native.lastFailure,'deadline');assert.equal(f.definition.api.stats().pulls,0);assert.equal((await d.getActivity()).status,'source-error');
});
test('SDK mock policy survives common setup without physical fallback claims',async t=>{
 const f=fixture(t,'mock',{selection:{kind:'sdk-mock',modelName:new TextEncoder().encode('mock'),serialNumber:new TextEncoder().encode('serial')}}),d=await f.api.start('board'),p=await d.getProfile();assert.equal(p.data.profile.identity.isMock,true);assert.equal(p.data.profile.physicalIdentityVerified,false);assert.equal((await d.getActivity()).status,'ok');await d.disconnect();clean(f.definition.api.lastCloseResult);
});
test('startup identity failure retains native failure and checked cleanup',async t=>{
 const o=options('common-wrong-candidate');o.selection.candidateIndex=0;const definition=ultraleapHapticsDevice(o),api=createHealthApi({board:definition});t.after(()=>api.close());await assert.rejects(api.start('board'));const r=definition.api.lastCloseResult;assert.equal(r.failure.code,'ownership');assert.equal(r.failure.identity.identifier[0],79);assert.equal(r.forced,false);assert.equal(r.handleClosed,true);assert.equal(r.contextClosed,true);assert.equal(definition.api.lastFailure,'ownership');
});
for(const mode of ['read-error','overflow-count','starts-emitting','changed-identity'])test(mode+':native read failure cannot become stale data or a successful callback',async t=>{
 let calls=0;const f=fixture(t,mode,{onObservation:()=>{calls++;}}),d=await f.api.start('board'),r=await d.getActivity();assert.equal(r.status,'source-error');await until(()=>f.definition.api.lastCloseResult);assert.ok(f.definition.api.lastCloseResult.failure);assert.equal(f.definition.api.lastCloseResult.processExited,true);assert.equal(calls,0);assert.equal(f.definition.api.stats().delivered,0);assert.equal(f.definition.api.lastCloseResult.physicalStopAcknowledged,false);
});
test('blocked native read ends through coordinator deadline with honest cleanup uncertainty',async t=>{
 const f=fixture(t,'read-hang',{timeoutMs:500,closeTimeoutMs:100}),d=await f.api.start('board');assert.equal((await d.getActivity()).status,'source-error');await until(()=>f.definition.api.lastCloseResult);assert.equal(f.definition.api.lastCloseResult.forced,true);assert.equal(f.definition.api.lastCloseResult.processExited,true);await assert.rejects(d.disconnect(),{code:'source-error'});
});
test('startup abort awaits native actual exit instead of publishing ready',async t=>{
 const f=fixture(t,'init-hang',{closeTimeoutMs:100}),a=new AbortController(),p=f.api.start('board',{signal:a.signal});await pause(150);a.abort();await assert.rejects(p);await until(()=>f.definition.api.lastCloseResult);assert.equal(f.definition.api.lastCloseResult.processExited,true);assert.equal(f.definition.api.lastCloseResult.forced,true);
});
test('coordinator deadline cancels a held observer and preserves checked cleanup',async t=>{
 const f=fixture(t,'normal',{onObservation:()=>new Promise(()=>{})},{timeoutMs:700}),d=await f.api.start('board');assert.equal((await d.getActivity()).status,'deadline');await f.api.close();clean(f.definition.api.lastCloseResult);
});
for(const mode of ['close-error','exit-error'])test(mode+':uncertain native cleanup rejects disconnect and remains immutable as a snapshot',async t=>{
 const f=fixture(t,mode),d=await f.api.start('board');await assert.rejects(d.disconnect(),{code:'source-error'});const receipt=f.definition.api.lastCloseResult;assert.equal(receipt.forced,true);assert.equal(receipt.processExited,true);receipt.forced=false;assert.equal(f.definition.api.lastCloseResult.forced,true);assert.equal(f.definition.api.lastCloseResult.physicalStopAcknowledged,false);
});
test('factory snapshots options/observer without invoking accessors;already aborted lifetime is inert',async t=>{
 let touched=false;const o=options();Object.defineProperty(o,'onObservation',{enumerable:true,get(){touched=true;return ()=>{};}});assert.throws(()=>ultraleapHapticsDevice(o));assert.equal(touched,false);assert.throws(()=>ultraleapHapticsDevice(options('normal',{onObservation:true})));const original=options(),definition=ultraleapHapticsDevice(original);original.selection.identifier[0]=0;const api=createHealthApi({board:definition});t.after(()=>api.close());const d=await api.start('board');assert.equal((await d.getActivity()).status,'ok');await d.disconnect();const a=new AbortController();a.abort();const f=fixture(t,'normal',{signal:a.signal});await assert.rejects(f.api.start('board'));assert.equal(f.definition.api.lastCloseResult,undefined);
});
for(const historyMode of ['peek','consume'])test(historyMode+':actual Node module worker runs common getters/stream/native API and cleanup',async()=>{
 const w=new Worker(new URL('./ultraleap-haptics-device-worker.mjs',import.meta.url),{workerData:options('normal',{historyMode})});let message;w.once('message',m=>{message=m;});await new Promise((res,rej)=>{w.once('error',rej);w.once('exit',n=>n===0?res():rej(Error('worker exit '+n)));});assert.equal(message.ok,true,message.error);assert.equal(message.proof.awaitedObservationPerBatch,true);assert.equal(message.proof.vendorLibraryLoaded,false);
});
