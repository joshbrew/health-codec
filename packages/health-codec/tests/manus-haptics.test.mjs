import test from 'node:test';import assert from 'node:assert/strict';
import {decodeManusStopReceipt,decodeManusHapticsStatus,decodeManusVibrationReceipt,decodeManusNativeClose,manusDevice} from '../dist/local/manus.js';
import {fixture,selection,closed} from './fixtures/manus-device.mjs';
const stop={gloveId:42,cueId:1n,reason:'hold-expired',outcome:'sdk-zero-dispatched',attempted:true,identityVerified:true,lookupCode:0,sdkCode:0,physicalConfirmation:'not-reported'};
const cue={gloveId:42,cueId:2n,expiresMonotonicNs:18446744073709551615n,accepted:true,sdkCode:0,powers:[-0,.1,.2,.3,.4],physicalConfirmation:'not-reported'};
const uncertain={...stop,outcome:'unconfirmed',reason:'close',sdkCode:3};
const status={enabled:true,quarantined:true,active:[{gloveId:42,cueId:1n,expiresMonotonicNs:120n,uncertain:true}],lastStops:[uncertain]};
test('native dispatch receipt retains full uint64 expiry and effective native powers without executing output',()=>{
 const input={...cue,extension:{value:'kept'}},r=decodeManusVibrationReceipt(input);input.extension.value='changed';assert.equal(r.expiresMonotonicNs,18446744073709551615n);assert.equal(r.extension.value,'kept');assert.equal(Object.is(r.powers[0],-0),true);assert.equal(r.physicalConfirmation,'not-reported');
});
test('replacement receipts require a completed scoped earlier zero',()=>{
 assert.equal(decodeManusVibrationReceipt({...cue,replaced:stop}).replaced.cueId,1n);
 for(const replaced of [{...stop,gloveId:43},{...stop,cueId:2n},uncertain])assert.throws(()=>decodeManusVibrationReceipt({...cue,replaced}));
});
test('idle,SDK-zero and unconfirmed stops keep distinct native progress',()=>{
 assert.equal(decodeManusStopReceipt(stop).outcome,'sdk-zero-dispatched');assert.equal(decodeManusStopReceipt(uncertain).sdkCode,3);
 assert.equal(decodeManusStopReceipt({gloveId:42,cueId:0n,reason:'explicit',outcome:'idle',attempted:false,identityVerified:false,physicalConfirmation:'not-reported'}).outcome,'idle');
 const lost={gloveId:42,cueId:1n,reason:'close',outcome:'unconfirmed',attempted:false,identityVerified:false,physicalConfirmation:'not-reported'};
 assert.equal(decodeManusStopReceipt(lost).lookupCode,undefined);assert.equal(decodeManusStopReceipt({...lost,lookupCode:-123}).lookupCode,-123);
 const thrown={...uncertain};delete thrown.sdkCode;assert.equal(decodeManusStopReceipt(thrown).sdkCode,undefined);
});
test('receipt contradictions cannot manufacture acceptance or physical confirmation',()=>{
 for(const r of [{...cue,accepted:false},{...cue,sdkCode:7},{...cue,physicalConfirmation:'confirmed'},{...cue,powers:[1,1,1,1,NaN]},{...cue,cueId:1}])assert.throws(()=>decodeManusVibrationReceipt(r));
 for(const r of [{...stop,sdkCode:1},{...stop,lookupCode:4},{...stop,attempted:false},{...stop,outcome:'physical-stop-confirmed'},{...uncertain,sdkCode:0},{...uncertain,identityVerified:false}])assert.throws(()=>decodeManusStopReceipt(r));
});
test('native status preserves unresolved cues,sticky quarantine and bounded stop history',()=>{
 const r=decodeManusHapticsStatus(status);assert.equal(r.active[0].uncertain,true);assert.equal(r.lastStops[0].sdkCode,3);assert.equal(r.lastStops[0].physicalConfirmation,'not-reported');
 for(const change of [r=>r.quarantined=false,r=>r.enabled=false,r=>r.active.push({...r.active[0]}),r=>r.lastStops.push({...r.lastStops[0]})]){const r=structuredClone(status);change(r);assert.throws(()=>decodeManusHapticsStatus(r));}
});
test('native close cannot label unresolved haptics as clean cleanup',()=>{
 assert.equal(decodeManusNativeClose({...closed,forced:true,haptics:status}).haptics.quarantined,true);
 assert.throws(()=>decodeManusNativeClose({...closed,haptics:status}));assert.equal(decodeManusNativeClose({...closed,haptics:{enabled:true,quarantined:false,active:[],lastStops:[stop]}}).haptics.lastStops[0].outcome,'sdk-zero-dispatched');
});
test('native haptic envelopes share whole-payload byte/value/getter bounds',()=>{
 let invoked=false;const r={...cue};Object.defineProperty(r,'extension',{enumerable:true,get(){invoked=true;return 0;}});assert.throws(()=>decodeManusVibrationReceipt(r));assert.equal(invoked,false);
 assert.throws(()=>decodeManusHapticsStatus({...status,extra:'x'.repeat(1000)},{maxBytes:100}));
});
test('native policy/status capacities and counters reject impossible snapshots',()=>{
 assert.throws(()=>decodeManusHapticsStatus({...status,active:Array.from({length:33},(_,i)=>({...status.active[0],gloveId:i+1}))}));
 assert.throws(()=>decodeManusVibrationReceipt({...cue,cueId:9007199254740992n}));assert.throws(()=>decodeManusVibrationReceipt({...cue,expiresMonotonicNs:0n}));
});
test('common data bridge retains native failed-output cleanup without providing a JavaScript executor',async()=>{
 const {host}=fixture();host.close=async()=>({...closed,forced:true,haptics:status});const d=manusDevice({host,expectedSdkVersion:'3.2.1'}),context={signal:new AbortController().signal},ready=await d.setup(selection,context);await d.disconnect({...context,session:ready.session});assert.equal(d.api.lastCloseResult.native.haptics.active[0].cueId,1n);assert.equal(d.api.lastCloseResult.native.haptics.lastStops[0].sdkCode,3);assert.equal(typeof d.commands.output,'function');
});
