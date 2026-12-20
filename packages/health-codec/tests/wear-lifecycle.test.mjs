import test from 'node:test';
import assert from 'node:assert/strict';
import {createWearClient} from '../dist/local/wear/index.js';
import {createHealthApi} from '../dist/api/index.js';
import {wearDevice} from '../dist/api/local-sources.js';
const source={targetUserId:'owner',connectionId:'connection',deviceId:'watch',transport:'wear-data-layer'};
const setup={nodeId:'watch',source,streams:['samsung.spo2']};
const profile={heightCm:172.5,weightKg:65.25,age:30,gender:0};
const deferred=()=>{let resolve;const promise=new Promise(r=>{resolve=r;});return {promise,resolve};};
function host(overrides={}) {
 const calls=[];
 const bridge={nodes:async()=>({nodes:[]}),exchange:async({request,signal})=>{
   calls.push({request,signal});
   if(overrides[request.op])return overrides[request.op]({request,signal});
   return {version:1,ok:true,sessionId:request.sessionId,readIndex:request.readIndex,batch:null,discardedQueuedSamples:3,unacknowledgedSamples:2};
 }};
 return {calls,bridge,client:createWearClient(bridge,{timeoutMs:30,cleanupTimeoutMs:30})};
}
test('pre-aborted setup does not dispatch a start or stop',async()=>{
 const h=host(),c=new AbortController();c.abort();await assert.rejects(h.client.start({...setup,signal:c.signal}),{name:'AbortError'});assert.equal(h.calls.length,0);
 await assert.rejects(h.client.start({...setup,signal:{}}),/AbortSignal/);assert.equal(h.calls.length,0);
 const session=await h.client.start(setup);await assert.rejects(session.read({signal:{}}),/AbortSignal/);assert.equal(await session.read(),null);await session.stop();
});
test('cancelled startup forwards abort and uses one independent cleanup request',async()=>{
 const hold=deferred(),h=host({start:()=>hold.promise}),c=new AbortController();
 const pending=h.client.start({...setup,signal:c.signal});await Promise.resolve();c.abort();await assert.rejects(pending,error=>{assert.equal(error.name,'AbortError');assert.deepEqual(error.closeResult,{discardedQueuedSamples:3,unacknowledgedSamples:2});return true;});
 assert.equal(h.calls[0].signal.aborted,true);assert.deepEqual(h.calls.map(x=>x.request.op),['start','stop']);hold.resolve({version:1,ok:true,sessionId:h.calls[0].request.sessionId});
});
test('ignored bridge cancellation cannot accumulate abandoned starts',async()=>{
 const hold=deferred(),h=host({start:()=>hold.promise});await assert.rejects(h.client.start(setup),{name:'TimeoutError'});
 await assert.rejects(h.client.start(setup),/still pending/);assert.deepEqual(h.calls.map(x=>x.request.op),['start','stop']);hold.resolve({version:1,ok:true});
});
test('cleanup timeout is bounded,not retried,and blocks an unconfirmed restart',async()=>{
 const hold=deferred(),h=host({stop:()=>hold.promise}),s=await h.client.start(setup);
 const one=s.stop();assert.strictEqual(s.stop(),one);await assert.rejects(one,{name:'TimeoutError'});await assert.rejects(h.client.start(setup),/cleanup unconfirmed/);
 assert.equal(h.calls.filter(x=>x.request.op==='stop').length,1);hold.resolve({version:1,ok:true,discardedQueuedSamples:0,unacknowledgedSamples:0});
});
test('stalled read has a deadline and no extra pending exchange;late data does not advance the index',async()=>{
 const hold=deferred();let first=true;
 const h=host({read:({request})=>first?(first=false,hold.promise):Promise.resolve({version:1,ok:true,sessionId:request.sessionId,readIndex:request.readIndex,batch:null})});
 const s=await h.client.start(setup);await assert.rejects(s.read(),{name:'TimeoutError'});await assert.rejects(s.read(),/still pending/);assert.equal(h.calls.filter(x=>x.request.op==='read').length,1);
 hold.resolve({version:1,ok:true,sessionId:s.sessionId,readIndex:0,batch:null});await new Promise(r=>setTimeout(r,0));assert.equal(await s.read(),null);
 assert.deepEqual(h.calls.filter(x=>x.request.op==='read').map(x=>x.request.readIndex),[0,0]);await s.stop();
});
test('stop cancels an outstanding read promptly even if its bridge promise never settles',async()=>{
 const hold=deferred(),h=host({read:()=>hold.promise}),s=await h.client.start(setup);const pending=assert.rejects(s.read(),/closed/);
 await Promise.resolve();assert.deepEqual(await s.stop(),{discardedQueuedSamples:3,unacknowledgedSamples:2});await pending;assert.equal(s.closed,true);hold.resolve(null);
});
test('session abort closes delivery and dispatches exactly one stop',async()=>{
 const h=host(),c=new AbortController(),s=await h.client.start({...setup,signal:c.signal});c.abort();await s.stop();await assert.rejects(s.read(),/closed/);assert.equal(h.calls.filter(x=>x.request.op==='stop').length,1);
});
test('inventory and capabilities are bounded and cancellable without starting sensors',async()=>{
 const hold=deferred(),c=new AbortController();let signal;
 const client=createWearClient({nodes:async(o)=>{signal=o.signal;return hold.promise;},exchange:async()=>{throw Error('no sensor calls');}},{timeoutMs:20});
 const inventory=client.devices({signal:c.signal});await Promise.resolve();c.abort();await assert.rejects(inventory,{name:'AbortError'});assert.equal(signal.aborted,true);hold.resolve({nodes:[]});
 const h=host({capabilities:()=>new Promise(()=>{})});await assert.rejects(h.client.capabilities('watch'),{name:'TimeoutError'});assert.equal(h.calls.length,1);
});
test('profile inputs require exact own fields and native ranges before dispatch',async()=>{
 const h=host();let getters=0;
 for(const p of [undefined,{...profile,age:1.5},{...profile,heightCm:19},{...profile,weightKg:501},{...profile,gender:2},{...profile,extra:1},{...profile,get age(){getters++;return 30;}}])await assert.rejects(h.client.start({...setup,streams:['samsung.bia'],samsungUserProfile:p}));
 await assert.rejects(h.client.start({...setup,samsungUserProfile:profile}));assert.equal(getters,0);assert.equal(h.calls.length,0);
});
test('BIA/MF-BIA send a detached explicit profile;other sessions do not send personal inputs',async()=>{
 for(const stream of ['samsung.bia','samsung.mf-bia']){const h=host(),p={...profile};const s=await h.client.start({...setup,streams:[stream],samsungUserProfile:p});p.weightKg=100;assert.deepEqual(h.calls[0].request.samsungUserProfile,profile);await s.stop();}
 const h=host(),s=await h.client.start(setup);assert.equal('samsungUserProfile'in h.calls[0].request,false);await s.stop();
});
test('a second session is refused before sending another start',async()=>{
 const h=host(),s=await h.client.start(setup);await assert.rejects(h.client.start(setup),/already active/);assert.equal(h.calls.length,1);await s.stop();const next=await h.client.start(setup);await next.stop();
});
test('common setup cancellation reaches the real pending bridge start and retains native getters',async()=>{
 const hold=deferred(),started=deferred(),h=host({start:()=>{started.resolve();return hold.promise;}}),c=new AbortController();
 const device=createHealthApi({watch:wearDevice(h.client,{oxygenSaturation:['samsung.spo2']})}).device('watch');
 const result=device.start({...setup,signal:c.signal});await started.promise;c.abort();await assert.rejects(result);await new Promise(resolve=>setTimeout(resolve,0));
 assert.equal(typeof device.getOxygenSaturation,'function');assert.deepEqual(device.api.lastCloseResult,{discardedQueuedSamples:3,unacknowledgedSamples:2});assert.equal(h.calls[0].signal.aborted,true);assert.equal(h.calls.filter(x=>x.request.op==='stop').length,1);hold.resolve({version:1,ok:true});
});
