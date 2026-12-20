import test from'node:test';import assert from'node:assert/strict';
import{createWearClient,samsungRunningDevice}from'../dist/local/samsung-running.js';
import{decodeWearBatch}from'../dist/local/wear/index.js';
import{createHealthApi}from'../dist/api/index.js';
import{runningFixture,runningSetup}from'./samsung-running-fixture.mjs';
const input={clock:'watch-system-epoch-ms',values:[0,120.25],timestampsEpochMs:[1000n,1000n]};
async function session(h=runningFixture()){const c=createWearClient(h.bridge,{timeoutMs:30,cleanupTimeoutMs:30});return {h,s:await c.start({...runningSetup,streams:['samsung.sweat-loss']})};}
test('factory is inert and setup attaches without starting exercise or inventing cadence',async()=>{
 const h=runningFixture(),d=createHealthApi({watch:samsungRunningDevice(createWearClient(h.bridge))}).device('watch');assert.equal(h.calls.length,0);await d.start(runningSetup);assert.deepEqual(h.calls.map(c=>c.request.op),['start']);assert.deepEqual(h.calls[0].request.streams,['samsung.sweat-loss']);assert.equal(d.api.connection().exercise.phase,'prepared');await d.disconnect();
});
test('common commands preserve exact cadence,typed final payload and native session access',async()=>{
 const h=runningFixture(),d=createHealthApi({watch:samsungRunningDevice(createWearClient(h.bridge))}).device('watch');await d.start(runningSetup);
 const begin=await d.command('beginRunning');assert.equal(begin.status,'ok');assert.equal(begin.data.watchEpochMs,1000n);
 await d.command('feedCadence',input);assert.deepEqual(h.calls[2].request.command.timestampsEpochMs,['1000','1000']);assert.deepEqual(h.calls[2].request.command.values,[0,120.25]);
 await d.command('finishRunning');assert.equal(h.calls.filter(x=>x.request.op==='stop').length,0);const result=await d.getActivity();assert.equal(result.status,'ok');assert.equal(result.raw.channels[0].unit,'mL');assert.equal(result.raw.timestamps[0],9223372036854775000n);assert.equal(d.api.connection().exercise.phase,'result-ready');await d.disconnect();assert.equal(d.api.lastCloseResult.discardedQueuedSamples,0);
});
test('only an exclusive sweat-loss session may supply running commands',async()=>{
 const h=runningFixture(),client=createWearClient(h.bridge);await assert.rejects(client.start({...runningSetup,streams:['samsung.sweat-loss','android.accelerometer']}),/exclusive/);assert.equal(h.calls.length,0);
 const s=await client.start({...runningSetup,samsungUserProfile:undefined,streams:['android.accelerometer']});assert.equal(s.exercise,undefined);await s.stop();
});
test('200 native cadence samples pass unchanged;oversized,mismatched,negative and inferred clocks reject before I/O',async()=>{
 const{h,s}=await session();await s.exercise.beginRunning();
 for(const patch of [{clock:'phone-epoch-ms'},{values:[]},{values:[-1,2]},{values:[Infinity,2]},{values:Array(201).fill(1),timestampsEpochMs:Array(201).fill(1000n)},{timestampsEpochMs:[1n]},{timestampsEpochMs:[1001n,1000n]},{timestampsEpochMs:[1000,1001]},{timestampsEpochMs:[0n,9223372036854775808n]}])assert.throws(()=>s.exercise.feedCadence({...input,...patch}));
 assert.equal(h.calls.length,2);await s.exercise.feedCadence({...input,values:Array(200).fill(120.125),timestampsEpochMs:Array(200).fill(1000n)});assert.equal(h.calls[2].request.command.values.length,200);await s.stop();
});
test('lost command response retains immutable request,index and explicit retry',async()=>{
 const{h,s}=await session();await s.exercise.beginRunning();const values=[100,120],times=[1000n,1001n];h.lose='exercise';await assert.rejects(s.exercise.feedCadence({...input,values,timestampsEpochMs:times}),/lost/);values[0]=999;times[0]=9999n;
 await assert.rejects(s.exercise.finishRunning(),/pending exercise/);await s.exercise.retry();const commands=h.calls.filter(c=>c.request.op==='exercise');assert.equal(commands[1].request.commandIndex,commands[2].request.commandIndex);assert.deepEqual(commands[1].request.command,commands[2].request.command);assert.deepEqual(commands[2].request.command.values,[100,120]);await s.stop();
});
test('malformed receipt cannot advance command index or permit a new command',async()=>{
 const{h,s}=await session();h.invalid={version:1,ok:true,sessionId:s.sessionId,commandIndex:9,exercise:{phase:'running',watchEpochMs:'1000'}};await assert.rejects(s.exercise.beginRunning(),/receipt/);await s.exercise.retry();assert.deepEqual(h.calls.filter(x=>x.request.op==='exercise').map(x=>x.request.commandIndex),[0,0]);await s.stop();
});
test('confirmed native rejection allows a corrected request at the original index',async()=>{
 const{h,s}=await session();h.invalid={version:1,ok:false,error:'cadence-requires-running'};await assert.rejects(s.exercise.feedCadence(input),/requires-running/);await s.exercise.beginRunning();assert.deepEqual(h.calls.filter(x=>x.request.op==='exercise').map(x=>x.request.commandIndex),[0,0]);await s.stop();
});
test('cancelled command forwards signal and can only replay the original unresolved command',async()=>{
 const{h,s}=await session();let resolve;h.waiting=new Promise(r=>{resolve=r;});const c=new AbortController(),p=s.exercise.beginRunning({signal:c.signal});await Promise.resolve();c.abort();await assert.rejects(p,{name:'AbortError'});assert.equal(h.calls.at(-1).signal.aborted,true);resolve();h.waiting=undefined;await new Promise(r=>setTimeout(r,0));await s.exercise.retry();await s.stop();
});
test('stop cancels an in-flight exercise command without repeating it',async()=>{
 const{h,s}=await session();let resolve;h.waiting=new Promise(r=>{resolve=r;});const pending=assert.rejects(s.exercise.beginRunning(),/closed/);await Promise.resolve();resolve();h.waiting=undefined;await s.stop();await pending;assert.equal(s.exercise.phase,'closed');assert.equal(h.calls.filter(x=>x.request.op==='exercise').length,1);
});
test('pre-aborted commands send nothing and do not poison a valid later command',async()=>{
 const{h,s}=await session();const c=new AbortController();c.abort();await assert.rejects(s.exercise.beginRunning({signal:c.signal}),{name:'AbortError'});assert.equal(h.calls.length,1);await s.exercise.beginRunning();await s.stop();
});
test('native sweat loss requires the declared layout and integral status;flags remain unedited',()=>{
 const page={sessionId:'fixture',stream:'samsung.sweat-loss',sequence:0,sampleSequence:0,droppedSamples:0,clock:'samsung-sdk-ms',timestamps:['1'],channels:[{key:'sweatLoss',unit:'mL',values:[0]}],extras:[{STATUS:65}]};
 const decoded=decodeWearBatch(page,runningSetup.source,'fixture');assert.equal(decoded.extras[0].STATUS,65);assert.equal(decoded.channels[0].values[0],0);
 for(const patch of [{channels:[{...page.channels[0],unit:'L'}]},{channels:[{...page.channels[0],key:'water'}]},{extras:[{STATUS:1.5}]}])assert.throws(()=>decodeWearBatch({...page,...patch},runningSetup.source,'fixture'));
});
test('profile factory rejects user-selected streams instead of silently replacing them',async()=>{
 const h=runningFixture(),d=createHealthApi({watch:samsungRunningDevice(createWearClient(h.bridge))}).device('watch');await assert.rejects(d.start({...runningSetup,streams:['android.accelerometer']}));assert.equal(h.calls.length,0);
});
