import test from'node:test';import assert from'node:assert/strict';import{createServer}from'node:net';import{setTimeout as delay}from'node:timers/promises';
import{createHealthApi}from'health-codec/api';import{sensoDevice}from'health-codec-node/senso/device';
import{runSensoFrameworkProof}from'./senso-device-proof.mjs';
const mac='aa:bb:cc:dd:ee:ff',source={targetUserId:'participant',connectionId:'common',deviceId:'chosen'},selection={mac,hand:'lh',version:'3.1'};
const state=(n=0)=>({type:'state',src:mac,version:'3.1',glove:'lh',battery:n,calibrated:2.5,frames_rx:n});
const raw=(n=0)=>({type:'raw_data',src:mac,name:'SensoDK3',version:'3.1',glove:'lh',data:{imu_0:[0,n,0,0,-1,0,0,0],imu_8:[0,0,0,0,-1,0,0,0]},future:{nullable:null}});
const text=p=>JSON.stringify(p)+'\n';
async function fixture(t,handler=s=>s.write(text(state())),options={}){
 const peers=new Set(),server=createServer(s=>{peers.add(s);s.on('error',()=>{});s.on('close',()=>peers.delete(s));handler(s);});await new Promise((r,j)=>{server.once('error',j);server.listen(0,'127.0.0.1',r);});
 t.after(async()=>{for(const s of peers)s.destroy();await new Promise(r=>server.close(r));});
 const config={protocol:'dk3',transport:'tcp',remote:{address:'127.0.0.1',port:server.address().port},source,selection,identityTimeoutMs:1000,readTimeoutMs:1000,closeTimeoutMs:500,...options},definition=sensoDevice(config),api=createHealthApi({glove:definition},{maxPending:1});t.after(()=>api.close());
 return{config,definition,api,peers};
}
const clean=r=>{assert.equal(r.forced,false);assert.equal(r.socketClosed,true);assert.equal(r.workerExited,true);};
async function until(fn){for(let n=0;n<200;n++){if(await fn())return;await delay(5);}assert.fail('Condition deadline');}

test('inert constructor validates local callbacks,cache/skip budgets and native options before opening',()=>{
 const base={protocol:'dk3',transport:'tcp',remote:{address:'127.0.0.1',port:12345},source,selection};let calls=0;
 for(const extra of [{onObservation:1},{cache:{maxWireBytes:0}},{maxSkippedReadings:0},{cache:{unknown:true}},{providerModule:'arbitrary'}])assert.throws(()=>sensoDevice({...base,...extra}));
 assert.throws(()=>sensoDevice({...base,get onObservation(){calls++;return()=>{};}}));assert.equal(calls,0);const d=sensoDevice(base);assert.equal(d.id,'senso');assert.deepEqual(d.reservedCommands,['status']);assert.throws(()=>d.api.connection(),{code:'closed'});
});
test('familiar start/profile/events/activity preserve complete native raw data and exact connection methods',async t=>{
 const f=await fixture(t,s=>s.write(text(state())+text(raw()))),d=await f.api.start('glove');const profile=await d.getProfile();assert.equal(profile.status,'ok');assert.equal(profile.data.profile.observed.mac,mac);assert.equal(profile.data.profile.lastState.frame.packet.calibrated,2.5);assert.equal(profile.data.profile.lastState.frame.packet.battery,0);
 const e=await d.getEvents();assert.equal(e.status,'ok');assert.equal(e.data.events,e.raw);assert.equal(e.raw.frame.kind,'state');const activity=await d.getActivity();assert.equal(activity.status,'ok');assert.equal(activity.data.activity,activity.raw.frame.packet);assert.equal(activity.data.activity.data.imu_8[4],-1);assert.equal(activity.raw.frame.packet.future.nullable,null);
 assert.equal(d.api.connection().protocol,'dk3');assert.equal(typeof d.api.connection().sendQuery,'function');assert.equal(d.api.currentNative('raw_data'),activity.raw);assert.equal((await d.command('status')).data.cache.observed,2);await f.api.close();clean(f.definition.api.lastCloseResult);
});
test('profile/cache/status add no network reads or implicit queries',async t=>{
 const f=await fixture(t),d=await f.api.start('glove'),native=d.api.connection();const before=native.stats().delivered;await d.getProfile();await d.getProfile();d.api.currentNative('state');await d.command('status');await d.api.inspect();assert.equal(native.stats().delivered,before);const s=await native.inspect();assert.equal(s.queries,0);assert.equal(s.receivedPackets,1);await f.api.close();clean(f.definition.api.lastCloseResult);
});
test('callbacks are awaited once as data is consumed,not during setup/profile or repeated cache reads',async t=>{
 const seen=[];const f=await fixture(t,s=>s.write(text(state())+text(raw())),{onObservation:async(r,c)=>{seen.push(r);assert.equal(c.signal.aborted,false);await delay(5);}}),d=await f.api.start('glove');assert.equal(seen.length,0);await d.getProfile();assert.equal(seen.length,0);await d.getEvents();d.api.currentNative('state');await d.getActivity();assert.equal(seen.length,2);assert.equal((await d.command('status')).data.cache.callbacks,2);await f.api.close();clean(f.definition.api.lastCloseResult);
});
test('reserved status crosses a held application callback without consuming a second read credit',async t=>{
 let release,entered=false;const f=await fixture(t,undefined,{onObservation:()=>new Promise(r=>{entered=true;release=r;})}),d=await f.api.start('glove'),read=d.getEvents();await until(()=>entered);const status=await d.command('status');assert.equal(status.status,'ok');assert.equal(status.data.native.verified,true);assert.equal(status.data.cache.observed,1);release();assert.equal((await read).status,'ok');await f.api.close();clean(f.definition.api.lastCloseResult);
});
test('callback exceptions are sanitized,close ownership and remain visible as callback failure',async t=>{
 const f=await fixture(t,undefined,{onObservation(){throw Error('private application text');}}),d=await f.api.start('glove'),r=await d.getEvents();assert.equal(r.status,'source-error');await until(()=>f.definition.api.lastCloseResult!==undefined);assert.equal(f.definition.api.lastFailure,'callback');assert.equal(JSON.stringify(r).includes('private application text'),false);clean(f.definition.api.lastCloseResult);
});
test('abort releases an uncooperative callback without waiting for its promise to finish',async t=>{
 let entered=false;const f=await fixture(t,undefined,{onObservation:()=>{entered=true;return new Promise(()=>{});}}),d=await f.api.start('glove'),controller=new AbortController(),pending=d.getEvents({signal:controller.signal});await until(()=>entered);controller.abort();assert.equal((await pending).status,'aborted');await f.api.close();clean(f.definition.api.lastCloseResult);
});
test('latest cache replaces same-kind values,counts replacement and never retains endpoint metadata',async t=>{
 const f=await fixture(t,s=>s.write(text(state(1))+text({type:'adapters',nativeLog:'endpoint'})+text(state(2))),{endpointMetadata:true}),d=await f.api.start('glove');await d.getEvents();const m=await d.getEvents();assert.equal(m.raw.scope,'endpoint-metadata');assert.equal(m.raw.frame.packet.nativeLog,'endpoint');await d.getEvents();assert.equal(d.api.currentNative('state').frame.packet.battery,2);assert.throws(()=>d.api.currentNative('unknown'),{code:'input'});const status=await d.command('status');assert.deepEqual(status.data.cache.kinds,['state']);assert.equal(status.data.cache.cacheReplacements,1);await f.api.close();clean(f.definition.api.lastCloseResult);
});
test('disabled cache retains no sample snapshots while events remain fully available',async t=>{
 const f=await fixture(t,s=>s.write(text(state())+text(raw())),{cache:false}),d=await f.api.start('glove');assert.equal((await d.getProfile()).data.profile.cacheEnabled,false);assert.equal((await d.getProfile()).data.profile.lastState,null);assert.equal((await d.getEvents()).status,'ok');assert.equal(d.api.currentNative('state'),null);await d.getActivity();assert.equal(d.api.currentNative('raw_data'),null);assert.equal((await d.command('status')).data.cache.wireBytes,0);await f.api.close();clean(f.definition.api.lastCloseResult);
});
test('cache byte cap fails startup before common readiness and keeps actual cleanup evidence',async t=>{
 const f=await fixture(t,undefined,{cache:{maxWireBytes:32}});await assert.rejects(f.api.start('glove'),{code:'source-error'});assert.equal(f.definition.api.lastFailure,'capacity');clean(f.definition.api.lastCloseResult);
});
test('activity uses bounded skips instead of reclassifying state or endpoint metadata as motion',async t=>{
 const f=await fixture(t,s=>s.write(text(state())+text(state(1))+text(state(2))+text(raw())),{maxSkippedReadings:2}),d=await f.api.start('glove'),r=await d.getActivity();assert.equal(r.status,'source-error');await f.api.close();clean(f.definition.api.lastCloseResult);
});
test('remote setup cannot replace pinned source/peer/selection and late startup signals are detached',async t=>{
 const f=await fixture(t);await assert.rejects(f.api.start('glove',{remote:{address:'127.0.0.1',port:1}}),{code:'source-error'});assert.equal(f.peers.size,0);
 const controller=new AbortController(),d=await f.api.start('glove',{signal:controller.signal});controller.abort();assert.equal((await d.getEvents()).status,'ok');await f.api.close();clean(f.definition.api.lastCloseResult);
});
test('stream EOF has no duplicate/fabricated reading and preserves cached last native state until disconnect',async t=>{
 const f=await fixture(t,s=>s.end(text(state())+text(raw()))),d=await f.api.start('glove'),received=[];
 for await(const r of d.stream('events')){assert.equal(r.status,'ok');received.push(r.raw.frame.kind);}assert.deepEqual(received,['state','raw_data']);assert.equal((await d.command('status')).data.ended,true);assert.equal(d.api.currentNative('raw_data').frame.kind,'raw_data');await f.api.close();clean(f.definition.api.lastCloseResult);
});
test('native failure during idle closes the common token and invalidates cached samples',async t=>{
 const controller=new AbortController(),f=await fixture(t,undefined,{signal:controller.signal}),d=await f.api.start('glove');controller.abort();await until(()=>f.definition.api.lastCloseResult!==null&&f.definition.api.lastCloseResult!==undefined);assert.throws(()=>d.api.currentNative('state'),{code:'closed'});assert.equal((await d.command('status')).data.closed,true);clean(f.definition.api.lastCloseResult);
});
test('driver common handle exposes native pose/gesture data and source-specific cache kinds',async t=>{
 const pose={type:'position',src:mac,name:'driver',data:{type:'lh',palm:{pos:[0,0,0],quat:[1,0,0,0]},fingers:Array.from({length:5},()=>({ang:[0,0]}))}},gesture={type:'gesture',src:mac,data:{hand:'lh',name:'pinch_start',fingers:[1,0]}};
 const f=await fixture(t,s=>s.write(text(pose)+text(gesture)),{protocol:'driver',selection:{mac,hand:'lh'}}),d=await f.api.start('glove');await d.getActivity();const r=await d.getActivity();assert.equal(r.raw.frame.kind,'gesture');assert.deepEqual(r.data.activity.data.fingers,[1,0]);assert.equal(d.api.currentNative('gesture'),r.raw);assert.throws(()=>d.api.currentNative('raw_data'),{code:'input'});assert.equal((await d.getProfile()).data.profile.lastState,null);await f.api.close();clean(f.definition.api.lastCloseResult);
});
for(const sockets of[false,true])test('common definition crosses actual '+(sockets?'socket':'HTTP')+' workers with native clocks/raw data',()=>runSensoFrameworkProof(sockets));
