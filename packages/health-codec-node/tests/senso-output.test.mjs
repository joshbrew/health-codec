import test from'node:test';import assert from'node:assert/strict';import{createServer}from'node:net';import{setTimeout as delay}from'node:timers/promises';
import{connectSenso}from'health-codec-node/senso';import{sensoDevice}from'health-codec-node/senso/device';import{createHealthApi}from'health-codec/api';import{driverOutput}from'../src/integrations/senso/output.mjs';
const mac='aa:bb:cc:dd:ee:ff',policy={maxDurationMs:2000,maxStrength:5,maxSourceAgeMs:5000,stopTimeoutMs:100},request={motor:'index',durationMs:1000,strength:3};
const pose=(hand='lh')=>({src:mac,type:'position',name:'driver',data:{type:hand,palm:{pos:[0,0,0],quat:[1,0,0,0]},fingers:Array.from({length:5},()=>({ang:[0,0]}))}});
const line=p=>JSON.stringify(p)+'\n';
async function fixture(t,{packet=pose(),output=policy,...extra}={}){
 const peers=new Set(),packets=[];let peer;const server=createServer(s=>{peer=s;peers.add(s);s.on('error',()=>{});s.on('close',()=>peers.delete(s));let pending='';s.on('data',b=>{pending+=b.toString();let i;while((i=pending.indexOf('\n'))>=0){packets.push(JSON.parse(pending.slice(0,i)));pending=pending.slice(i+1);}});s.write(line(packet));});
 await new Promise((r,j)=>{server.once('error',j);server.listen(0,'127.0.0.1',r);});t.after(async()=>{for(const p of peers)p.destroy();await new Promise(r=>server.close(r));});
 return{packets,get peer(){return peer;},options:{protocol:'driver',transport:'tcp',remote:{address:'127.0.0.1',port:server.address().port},selection:{mac,hand:'lh'},source:{targetUserId:'p',connectionId:'s',deviceId:'glove'},output,closeTimeoutMs:300,readTimeoutMs:2000,...extra}};
}
async function open(t,options){const c=await connectSenso(options);t.after(()=>c.close());return c;}
async function until(fn){for(let i=0;i<300;i++){if(await fn())return;await delay(5);}throw Error('condition timeout');}
function clean(receipt){assert.equal(receipt.forced,false);assert.equal(receipt.output.uncertain,false);assert.equal(receipt.workerExited,true);}

test('explicit driver policy only;invalid/missing limits and getters fail before construction',async()=>{
 const base={protocol:'driver',transport:'tcp',remote:{address:'127.0.0.1',port:1234},selection:{mac,hand:'lh'},source:{targetUserId:'p',connectionId:'s',deviceId:'g'}};
 for(const output of [{},{...policy,maxDurationMs:0},{...policy,maxStrength:11},{...policy,maxSourceAgeMs:0},{...policy,stopTimeoutMs:5001},{...policy,arbitrary:true}])await assert.rejects(connectSenso({...base,output}),{code:'input'});
 let calls=0;await assert.rejects(connectSenso({...base,output:{...policy,get maxStrength(){calls++;return 5;}}}),{code:'input'});assert.equal(calls,0);
 await assert.rejects(connectSenso({...base,protocol:'dk3',output:policy}),{code:'unsupported'});
});
test('read-only driver cannot actuate;invalid/retargeting requests never write',async t=>{
 const f=await fixture(t);delete f.options.output;const c=await open(t,f.options);await assert.rejects(c.vibrate(request),{code:'unsupported'});await assert.rejects(c.stopVibration(),{code:'unsupported'});assert.equal(f.packets.length,0);clean(await c.close());
});
test('finite named finger command is pinned,source-exact and one active effect only',async t=>{
 const f=await fixture(t),c=await open(t,f.options);for(const value of [{...request,dst:'00:00:00:00:00:01'},{...request,motor:1},{...request,durationMs:0},{...request,durationMs:2001},{...request,strength:0},{...request,strength:6},{...request,durationMs:1.5}])await assert.rejects(c.vibrate(value),{code:'input'});
 const r=await c.vibrate(request);assert.equal(r.acknowledgement,'local-tcp-write-only');await until(()=>f.packets.length===1);assert.deepEqual(f.packets[0],{dst:mac,type:'vibration',data:{type:'index',dur:1000,str:3}});await assert.rejects(c.vibrate(request),{code:'busy'});
 const stop=await c.stopVibration();assert.equal(stop.stopped,true);await until(()=>f.packets.length===2);assert.deepEqual(f.packets[1],{dst:mac,type:'vibration',data:{type:'index',dur:0,str:0}});assert.equal((await c.stopVibration()).stopped,false);clean(await c.close());
});
test('worker finite timer sends zero while parent event loop is blocked',async t=>{
 const f=await fixture(t),c=await open(t,f.options);await c.vibrate({...request,durationMs:100});const before=Date.now();Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,300);
 const status=await c.inspect();assert.equal(status.output.lastStop.reason,'duration');assert.ok(status.output.lastStop.writtenTimeMs-before<250);assert.equal(status.output.active,null);await until(()=>f.packets.length===2);clean(await c.close());
});
test('pose freshness expires independently of reads;gestures do not establish pose admission',async t=>{
 const gesture={src:mac,type:'gesture',data:{hand:'lh',name:'pinch_start',fingers:[0,1]}};
 const f=await fixture(t,{packet:gesture}),c=await open(t,f.options);await assert.rejects(c.vibrate(request),{code:'stale'});assert.equal(f.packets.length,0);clean(await c.close());
 const g=await fixture(t,{output:{...policy,maxSourceAgeMs:100}}),d=await open(t,g.options);await d.vibrate(request);await until(async()=>Boolean((await d.inspect()).output.lastStop));const s=await d.inspect();assert.equal(s.output.lastStop.reason,'stale');await assert.rejects(d.vibrate(request),{code:'stale'});clean(await d.close());
});
test('new selected pose renews freshness but never extends finite duration',async t=>{
 const f=await fixture(t,{output:{...policy,maxSourceAgeMs:200}}),c=await open(t,f.options);await c.read();await c.vibrate({...request,durationMs:500});
 for(let i=0;i<4;i++){await delay(100);f.peer.write(line(pose()));await c.read();}
 await until(async()=>Boolean((await c.inspect()).output.lastStop));assert.equal((await c.inspect()).output.lastStop.reason,'duration');clean(await c.close());
});
test('close and lifetime abort order own zero before socket cleanup',async t=>{
 for(const abort of [false,true]){const controller=new AbortController(),f=await fixture(t,{signal:controller.signal}),c=await open(t,f.options);await c.vibrate(request);if(abort)controller.abort();const receipt=await(abort?c.closedPromise:c.close());clean(receipt);assert.equal(receipt.output.lastStop.reason,'close');await until(()=>f.packets.length===2);assert.equal(f.packets[1].data.str,0);}
});
test('selected identity loss stops active output and preserves the identity failure',async t=>{
 const f=await fixture(t),c=await open(t,f.options);await c.read();await c.vibrate(request);const reading=c.read(),rejected=assert.rejects(reading,{code:'identity'});f.peer.write(line(pose('rh')));await rejected;const receipt=await c.closedPromise;clean(receipt);assert.equal(receipt.reason,'identity');await until(()=>f.packets.length===2);
});
test('policy is copied and native status crosses a pending read during output',async t=>{
 const output={...policy},f=await fixture(t,{output}),opening=connectSenso(f.options);output.maxStrength=10;const c=await opening;t.after(()=>c.close());await c.read();const read=c.read(),rejected=assert.rejects(read,{code:'closed'});await assert.rejects(c.vibrate({...request,strength:6}),{code:'input'});await c.vibrate(request);assert.equal((await c.inspect()).output.active.motor,'index');await c.stopVibration();clean(await c.close());await rejected;
});
test('common reserved stop crosses a held callback;setup cannot grant or retarget output',async t=>{
 let entered,release;const waiting=new Promise(r=>entered=r),held=new Promise(r=>release=r);const f=await fixture(t),api=createHealthApi({glove:sensoDevice({...f.options,onObservation:async()=>{entered();await held;}})});t.after(()=>api.close());const d=await api.start('glove');await d.command('vibrate',request);const read=d.getEvents();await waiting;const stop=await d.command('stopVibration');assert.equal(stop.data.stopped,true);assert.equal((await d.command('status')).data.native.output.active,null);release();await read;await api.close();
});

function unit(write,extra={}){const faults=[],options={protocol:'driver',selection:{mac},output:{...policy,stopTimeoutMs:30},writeTimeoutMs:30,...extra};const output=driverOutput(options,write,code=>faults.push(code));output.observePose(process.hrtime.bigint());return{output,faults};}
test('pending positive settles before zero;manual stop never permits a late positive',async()=>{
 let resolve;const writes=[],u=unit(bytes=>{writes.push(JSON.parse(new TextDecoder().decode(bytes)));if(writes.length===1)return new Promise(r=>resolve=r);});const start=u.output.start(request),rejected=assert.rejects(start,{code:'closed'}),stop=u.output.stop();await delay(5);assert.equal(writes.length,1);resolve();assert.equal((await stop).stopped,true);await rejected;assert.equal(writes[1].data.str,0);assert.equal((await u.output.shutdown()).uncertain,false);
});
test('positive write deadline stays uncertain after late settlement and a later zero',async()=>{
 let resolve;const writes=[],u=unit(bytes=>{writes.push(bytes);if(writes.length===1)return new Promise(r=>resolve=r);});await assert.rejects(u.output.start(request),{code:'deadline'});assert.deepEqual(u.faults,['deadline']);resolve();await u.output.stop();const receipt=await u.output.shutdown();assert.equal(receipt.uncertain,true);assert.equal(receipt.stops,1);assert.equal(writes.length,2);await assert.rejects(u.output.start(request),{code:'closed'});
});
test('never-settling positive and failed stop have bounded uncertain shutdown',async()=>{
 const u=unit(()=>new Promise(()=>{}));await assert.rejects(u.output.start(request),{code:'deadline'});const before=Date.now(),r=await u.output.shutdown();assert.equal(r.uncertain,true);assert.ok(Date.now()-before<500);
 const v=unit(()=>{if(v.output.snapshot().attempted&&v.called++)throw Error('private transport text');},{});v.called=0;await v.output.start(request);await assert.rejects(v.output.stop(),{code:'transport'});assert.equal((await v.output.shutdown()).uncertain,true);
});
test('stop write deadline cannot be cleared by eventual native completion',async()=>{
 let resolve,n=0;const u=unit(()=>{if(++n===2)return new Promise(r=>resolve=r);});await u.output.start(request);await assert.rejects(u.output.stop(),{code:'deadline'});resolve();assert.equal((await u.output.shutdown()).uncertain,true);
});
test('a pose arriving after a missed freshness deadline cannot revive the active effect',async()=>{
 let clock=0n;const writes=[],options={protocol:'driver',selection:{mac},output:{...policy,maxSourceAgeMs:50},writeTimeoutMs:50},output=driverOutput(options,b=>writes.push(JSON.parse(new TextDecoder().decode(b))),()=>{},()=>clock);
 output.observePose(clock);await output.start(request);clock=60000000n;output.observePose(clock);await delay(5);assert.equal(output.snapshot().lastStop.reason,'stale');assert.equal(writes[1].data.str,0);await output.shutdown();
});
