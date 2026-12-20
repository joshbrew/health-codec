import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createWearClient, decodeWearBatch, wearBatchToSignalBlock, type WearBridge } from '../src/local/wear/index';
const source = { targetUserId:'participant',connectionId:'connection',deviceId:'watch-node',transport:'wear-data-layer' };
function wire() { return { sessionId:'session',stream:'samsung.ppg',sequence:0,sampleSequence:0,droppedSamples:0,clock:'samsung-sdk-ms',timestamps:['1000','1040','1080'],channels:[{key:'green',unit:'count',values:[2,null,4]}],extras:[{GREEN_STATUS:0},{GREEN_STATUS:-1},{}] }; }
function mock() {
  const calls: Record<string,unknown>[] = []; let failure: string | undefined, response: unknown;
  let waiting: Promise<void> | undefined;
  const bridge: WearBridge = {
    async nodes() { return { nodes:[{id:'watch-node',name:'Watch',nearby:true},{id:'remote',name:'Remote',nearby:false}] }; },
    async exchange({request}) {
      calls.push(request); await waiting;
      if(failure) throw new Error(failure);
      if(response) return response;
      if(request.op === 'start') return {version:1,ok:true,sessionId:request.sessionId};
      if(request.op === 'read') return {version:1,ok:true,sessionId:request.sessionId,readIndex:request.readIndex,batch:{...wire(),sessionId:request.sessionId}};
      return {version:1,ok:true,discardedQueuedSamples:0,unacknowledgedSamples:0};
    }
  };
  return { calls,client:createWearClient(bridge),set failure(v: string | undefined) { failure=v; },set response(v: unknown) { response=v; },set waiting(v: Promise<void> | undefined) { waiting=v; } };
}
const options = {nodeId:'watch-node',source,streams:['samsung.ppg']};
test('exact Wear timestamps exceed safe-number range without precision loss',() => {
  const v = wire(); v.timestamps=['9223372036854775800','9223372036854775801','9223372036854775802'];
  assert.deepEqual(decodeWearBatch(v,source,'session').timestamps,[9223372036854775800n,9223372036854775801n,9223372036854775802n]);
});
test('sparse channels remain missing and raw quality metadata remains independent',() => {
  const v = wire(), batch = decodeWearBatch(v,source,'session');
  assert.deepEqual([...batch.valid[0]],[1,0,1]); assert.ok(Number.isNaN(batch.channels[0].values[1]));
  assert.equal(batch.extras[1].GREEN_STATUS,-1); v.extras[1].GREEN_STATUS=0; assert.equal(batch.extras[1].GREEN_STATUS,-1);
  assert.notEqual(batch.source,source); assert.ok(Object.isFrozen(batch.source));
});
test('Wire session, clock, integer and shape errors fail explicitly',() => {
  for(const patch of [{sessionId:'other'},{clock:'unix'},{sequence:-1},{sampleSequence:1.1},{droppedSamples:NaN},{timestamps:['01','40','80']},{timestamps:['9223372036854775808','40','80']},{timestamps:[]},{channels:[{key:'x',unit:'count',values:[Infinity,1,1]}]},{channels:[{key:'x',unit:'count',values:[1]}]},{extras:[]}]) assert.throws(() => decodeWearBatch({...wire(),...patch},source,'session'));
});
test('Duplicate channel names and excessive metadata are rejected',() => {
  const v = wire(); v.channels.push(v.channels[0]); assert.throws(() => decodeWearBatch(v,source,'session'),/channel shape/);
  assert.throws(() => decodeWearBatch({...wire(),extras:[{text:'a'.repeat(60000)},{},{}]},source,'session'),/budget/);
});
test('DSP conversion requires real present samples and timing regularity',() => {
  const v=wire(); const policy={sequence:0,sampleRateHz:25,toleranceMs:1,channels:['green'],origin:1000n};
  assert.throws(() => wearBatchToSignalBlock(decodeWearBatch(v,source,'session'),policy),/Missing/);
  v.channels[0].values=[1,2,3]; v.timestamps[2]='1084'; assert.throws(() => wearBatchToSignalBlock(decodeWearBatch(v,source,'session'),policy),/Irregular/);
  v.timestamps=['1000','1040','1039']; assert.throws(() => wearBatchToSignalBlock(decodeWearBatch(v,source,'session'),policy),/Irregular/);
});
test('DSP conversion preserves clock origin, original timestamps and sample loss',() => {
  const v=wire(); v.channels[0].values=[1,2,3]; v.sampleSequence=256; v.droppedSamples=8;
  const batch=decodeWearBatch(v,source,'session'), block=wearBatchToSignalBlock(batch,{sequence:7,sampleRateHz:25,toleranceMs:1,channels:['green'],origin:960n});
  assert.equal(block.startTimeMs,40); assert.match(block.clockId,/origin:960$/); assert.equal(block.wear.droppedSamples,8); assert.equal(block.wear.sampleSequence,256);
  assert.deepEqual(block.wear.timestamps,[1000n,1040n,1080n]); block.channels[0].values[0]=99; assert.equal(batch.channels[0].values[0],1);
});
test('Nanosecond monotonic clocks use a bigint origin before floating point conversion',() => {
  const v=wire(); v.clock='android-elapsed-realtime-ns'; v.timestamps=['9223372036774775800','9223372036814775800','9223372036854775800']; v.channels[0].values=[1,2,3];
  const block=wearBatchToSignalBlock(decodeWearBatch(v,source,'session'),{sequence:0,sampleRateHz:25,toleranceMs:0,channels:['green'],origin:9223372036774775800n}); assert.equal(block.startTimeMs,0);
  assert.throws(() => wearBatchToSignalBlock(decodeWearBatch(v,source,'session'),{sequence:0,sampleRateHz:25,toleranceMs:0,channels:['green'],origin:0n}),/distant/);
});
test('DSP conversion rejects ambiguous timing policies and channel selection',() => {
  const v=wire(); v.channels[0].values=[1,2,3]; const batch=decodeWearBatch(v,source,'session');
  for (const patch of [{sequence:-1},{sampleRateHz:0},{toleranceMs:21},{channels:['missing']},{channels:['green','green']}]) assert.throws(() => wearBatchToSignalBlock(batch,{sequence:0,sampleRateHz:25,toleranceMs:1,channels:['green'],origin:1000n,...patch}));
});
test('Node inventory only returns nearby devices',async () => { assert.deepEqual(await mock().client.devices(),[{id:'watch-node',name:'Watch'}]); });
test('Session routes source to selected watch and enforces one read at a time',async () => {
  const m=mock(), session=await m.client.start(options); let done!:()=>void; m.waiting=new Promise(resolve => {done=resolve;}); const pending=session.read();
  await assert.rejects(session.read(),/already pending/); done(); m.waiting=undefined; const batch=await pending; assert.equal(batch?.source.targetUserId,'participant'); assert.equal(batch?.sessionId,session.sessionId);
  await session.read(); assert.deepEqual(m.calls.filter(c=>c.op==='read').map(c=>c.readIndex),[0,1]); await session.stop(); await session.stop(); assert.equal(m.calls.filter(c=>c.op==='stop').length,1);
  await assert.rejects(session.read(),/closed/);
});
test('Lost response retries preserve the same read index',async () => {
  const m=mock(), session=await m.client.start(options); m.failure='lost response'; await assert.rejects(session.read(),/lost/); m.failure=undefined;
  await session.read(); assert.deepEqual(m.calls.filter(c=>c.op==='read').map(c=>c.readIndex),[0,0]); await session.stop();
});
test('Invalid start or wrong source causes no sensor RPC',async () => {
  const m=mock();
  for(const patch of [{source:{...source,deviceId:'other'}},{streams:[]},{streams:['x','x']},{androidPeriodUs:1}]) await assert.rejects(m.client.start({...options,...patch})); assert.equal(m.calls.length,0);
});
test('Failed start attempts explicit cleanup even when response is ambiguous',async () => {
  const m=mock(); m.response={version:1,ok:true,sessionId:'other'}; await assert.rejects(m.client.start(options),/mismatch/); assert.equal(m.calls.at(-1)?.op,'stop');
});
test('Stale, unknown-stream and rejected responses never reach consumers',async () => {
  const m=mock(), session=await m.client.start(options);
  for(const response of [{version:1,ok:false,error:'watch-expired'},{version:1,ok:true,sessionId:'old',readIndex:0,batch:null},{version:1,ok:true,sessionId:session.sessionId,readIndex:0,batch:{...wire(),sessionId:session.sessionId,stream:'unrequested'}}]) { m.response=response; await assert.rejects(session.read()); }
  m.response=undefined; await session.stop();
});
test('Stopping during an outstanding read suppresses its late response',async () => {
  const m=mock(), session=await m.client.start(options); let done!:()=>void; m.waiting=new Promise(resolve=>{done=resolve;}); const pending=session.read(); m.waiting=undefined;
  await session.stop(); done(); await assert.rejects(pending,/closed/);
});
test('Capability data distinguishes advertised support from permission grants',async () => {
  const m=mock(); m.response={version:1,ok:true,armed:false,samsung:'available',streams:[{id:'samsung.ecg',provider:'samsung',mode:'on-demand',permission:'required',nominalRateHz:500,channels:[{key:'ecg',unit:'mV'}]}]};
  const caps=await m.client.capabilities('watch-node'); assert.equal(caps.streams[0].permission,'required'); assert.equal(caps.streams[0].mode,'on-demand'); assert.equal(caps.armed,false);
  m.response={version:1,ok:true,armed:true,samsung:'available',streams:[{},{}]}; await assert.rejects(m.client.capabilities('watch-node'));
});
test('Actual Android-engine serialized fixture decodes without rounding or filling sparse fields',() => {
  const fixture=JSON.parse(readFileSync('tests/fixtures/wear-native.json','utf8'));
  const batch=decodeWearBatch(fixture,source,'test-session'); assert.equal(batch.timestamps[0],9223372036854775800n); assert.equal(batch.channels[0].values[0],.125); assert.equal(batch.valid[1][0],0); assert.deepEqual(batch.extras[0].IBI_LIST,[803,817]);
});
