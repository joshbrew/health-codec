import test from 'node:test';
import assert from 'node:assert/strict';
import { BridgeFrameDecoder,encodeBridgeMessage,decodeBridgeMessage,bridgeBatchToSignalBlock,MAX_BRIDGE_FRAME_BYTES,pairBridgeBatches } from '../src/bridges/index';
import type { BridgeBatch } from '../src/bridges/index';
import { SignalProcessor } from '../src/processing/index';
const source={targetUserId:'p',connectionId:'c',deviceId:'d',transport:'synthetic'};
function batch():BridgeBatch{return{source,streamId:'stream',sequence:0,sampleRateHz:250,clockId:'original-source',timestamps:new Float64Array([10,10.004,10.008]),channels:[{key:'eeg',unit:'uV',values:new Float64Array([1,2,3])}],native:{bufferedSamples:0,capacitySamples:128,atCapacity:false,droppedSamples:null}};}
test('paired bridge replies share timestamps only after validating source, cursor and exact time', () => {
  const raw = batch();
  const processed = { ...batch(), processing: {
    invalidSamples: 0, overflowSamples: 0, transformedChannels: ['eeg'],
  } };
  const pair = pairBridgeBatches(raw, { id: 1, batch: processed });
  assert.strictEqual(pair.raw, raw);
  assert.strictEqual(pair.processed?.timestamps, raw.timestamps);
  for (const mismatch of [
    { sequence: 1 }, { clockId: 'new-clock' }, { streamId: 'other' },
    { source: { ...source, targetUserId: 'unrelated' } },
    { timestamps: Float64Array.of(10, 10.004, 10.009) }, { processing: undefined },
  ]) {
    assert.throws(() => pairBridgeBatches(raw, { id: 1, batch: { ...processed, ...mismatch } }), /did not match/);
  }
  assert.throws(() => pairBridgeBatches(raw, { id: 1, batch: processed, hasProcessed: true }), /did not match/);
});
test('compact processed replies omit exactly one timestamp block and require the correct pending input', () => {
  const raw = batch(), processed = { ...batch(), processing: {
    invalidSamples: 0, overflowSamples: 0, transformedChannels: ['eeg'],
  } };
  const header = { id: 12, batch: processed };
  const ordinary = encodeBridgeMessage(header);
  const compact = encodeBridgeMessage(header, raw);
  assert.equal(ordinary.byteLength - compact.byteLength, raw.timestamps.byteLength);
  assert.throws(() => decodeBridgeMessage(compact), /pending paired input/);
  assert.throws(() => decodeBridgeMessage(compact, { ...raw, sequence: 1 }), /did not match/);
  assert.throws(() => decodeBridgeMessage(compact, { ...raw, timestamps: Float64Array.of(10) }), /sample budget/);
  assert.throws(() => encodeBridgeMessage({
    ...header, batch: { ...processed, timestamps: Float64Array.of(10, 10.004, 10.009) },
  }, raw), /did not match/);
  const decoded = decodeBridgeMessage(compact, raw);
  assert.deepEqual(decoded, decodeBridgeMessage(ordinary));
  assert.strictEqual(decoded.batch?.timestamps, raw.timestamps);
  assert.equal((decoded.batch?.channels[0].values as Float64Array).buffer, compact);
  assert.equal(decodeBridgeMessage(ordinary, raw).batch?.timestamps.buffer, ordinary);
});
test('binary bridge preserves every numeric format and original nonfinite sample payloads',()=>{
  const types=[Float32Array,Float64Array,Int8Array,Int16Array,Int32Array,BigInt64Array];
  for(const Type of types){const b=batch(); b.channels=[{key:'v',unit:'count',values:Type===BigInt64Array?new BigInt64Array([9223372036854775800n,-9223372036854775800n,0n]):new (Type as any)([-1,0,1])}];const result=decodeBridgeMessage(encodeBridgeMessage({id:1,batch:b})).batch!;assert.equal(result.channels[0].values.constructor,Type);assert.deepEqual([...result.channels[0].values],[...b.channels[0].values]);assert.deepEqual(result.timestamps,b.timestamps);}
  const b=batch();b.channels[0].values=new Float64Array([NaN,Infinity,-Infinity]);assert.deepEqual([...decodeBridgeMessage(encodeBridgeMessage({id:1,batch:b})).batch!.channels[0].values],[NaN,Infinity,-Infinity]);
});
test('binary strings preserve unicode, empty text and embedded nulls',()=>{const b=batch();b.channels=[{key:'marker',unit:'code',values:['β marker','','embedded\0null']}];assert.deepEqual(decodeBridgeMessage(encodeBridgeMessage({id:1,batch:b})).batch!.channels[0].values,b.channels[0].values);});
test('payload views share one owned frame, with all mixed widths aligned',()=>{
  const b=batch();b.channels=[{key:'short',unit:'count',values:new Int8Array([1,2,3])},{key:'big',unit:'count',values:new BigInt64Array([1n,2n,3n])}];const wire=encodeBridgeMessage({id:1,batch:b}), result=decodeBridgeMessage(wire).batch!;
  assert.equal(result.timestamps.buffer,wire);for(const c of result.channels)assert.equal((c.values as Float64Array).buffer,wire);assert.ok(Object.isFrozen(result.source));
});
test('gateway can patch a request ID without touching JSON, clocks or payload values',()=>{const wire=encodeBridgeMessage({id:4,batch:batch()}), copy=new Uint8Array(wire).slice();new DataView(wire).setUint32(16,314,true);assert.equal(decodeBridgeMessage(wire).id,314);copy.set(new Uint8Array(wire,16,4),16);assert.deepEqual(new Uint8Array(wire),copy);});
test('pipe framing accepts every byte split and multiple coalesced messages',()=>{
  const first=new Uint8Array(encodeBridgeMessage({id:1,batch:batch()})), second=new Uint8Array(encodeBridgeMessage({id:2,result:null}));const together=new Uint8Array(first.length+second.length);together.set(first);together.set(second,first.length);
  const decoder=new BridgeFrameDecoder(),received:number[]=[];for(const byte of together)decoder.feed(new Uint8Array([byte]),frame=>received.push(decodeBridgeMessage(frame).id));decoder.finish();assert.deepEqual(received,[1,2]);
  const joined=new BridgeFrameDecoder(),out:number[]=[];joined.feed(together,frame=>out.push(decodeBridgeMessage(frame).id));joined.finish();assert.deepEqual(out,[1,2]);
});
test('pipe truncation and oversized framing fail without allocating advertised payloads',()=>{
  const decoder=new BridgeFrameDecoder();decoder.feed(new Uint8Array(encodeBridgeMessage({id:1,result:true})).subarray(0,10),()=>{});assert.throws(()=>decoder.finish(),/Truncated/);
  const header=new Uint8Array(24);const v=new DataView(header.buffer);v.setUint32(0,0x31424348,true);v.setUint32(4,MAX_BRIDGE_FRAME_BYTES+1,true);assert.throws(()=>new BridgeFrameDecoder().feed(header,()=>{}),/budget/);
});
test('truncated, wrong-version and trailing payloads are rejected',()=>{
  for(const patch of [(v:DataView)=>v.setUint32(0,0,true),(v:DataView)=>v.setUint32(12,2,true),(v:DataView)=>v.setUint32(20,1,true),(v:DataView)=>v.setUint32(8,65537,true),(v:DataView)=>v.setUint32(4,1,true)]){const wire=encodeBridgeMessage({id:1,batch:batch()});patch(new DataView(wire));assert.throws(()=>decodeBridgeMessage(wire));}
  const wire=encodeBridgeMessage({id:1,result:null}),extended=new Uint8Array(wire.byteLength+8);extended.set(new Uint8Array(wire));new DataView(extended.buffer).setUint32(4,extended.length,true);assert.throws(()=>decodeBridgeMessage(extended.buffer),/Trailing/);
});
test('string and header budgets reject expensive repetition early',()=>{const b=batch();b.channels=[{key:'marker',unit:'code',values:['a'.repeat(1048576),'a'.repeat(1048576),'third']}];assert.throws(()=>encodeBridgeMessage({id:1,batch:b}),/budget/);assert.throws(()=>encodeBridgeMessage({id:1,result:'a'.repeat(65536)}),/header budget/);});
test('invalid numeric buffer ownership, counts and duplicate channels are rejected',()=>{
  const b=batch();b.channels[0].values=new Float64Array(new SharedArrayBuffer(24));assert.throws(()=>encodeBridgeMessage({id:1,batch:b}));
  for(const patch of [{sequence:-1},{sampleRateHz:-1},{timestamps:new Float64Array([NaN,2,3])},{native:{bufferedSamples:0,capacitySamples:128,atCapacity:false,droppedSamples:0}}])assert.throws(()=>encodeBridgeMessage({id:1,batch:{...batch(),...patch} as BridgeBatch}));
  const duplicate=batch();duplicate.channels=[duplicate.channels[0],duplicate.channels[0]];assert.throws(()=>encodeBridgeMessage({id:1,batch:duplicate}),/Duplicate/);
});
test('timing conversion checks the original clock and retains original timestamps',()=>{
  const b=batch(),block=bridgeBatchToSignalBlock(b,{channels:['eeg'],sampleRateHz:250,toleranceMs:.01,originSeconds:10});assert.equal(block.startTimeMs,0);assert.match(block.clockId,/original-source:origin:10/);assert.deepEqual(block.bridge.timestamps,b.timestamps);assert.notEqual(block.channels[0].values.buffer,(b.channels[0].values as Float64Array).buffer);
});
test('paired DSP can share timestamps while every numeric waveform keeps an independent buffer', () => {
  const raw = batch();
  const numeric = [
    Float32Array.of(-0, 1.5, -2.5), Float64Array.of(-0, NaN, Infinity),
    Int8Array.of(-3, 0, 3), Int16Array.of(-300, 0, 300), Int32Array.of(-30000, 0, 30000),
    BigInt64Array.of(-9007199254740991n, 0n, 9007199254740991n),
  ];
  raw.channels = numeric.map((values, row) => ({ key: 'row:' + row, values, unit: 'count', label: 'Native row' }));
  const options = { channels: raw.channels.map(channel => channel.key), sampleRateHz: 250, toleranceMs: 0.01, originSeconds: 10 };
  const owned = bridgeBatchToSignalBlock(raw, options);
  const shared = bridgeBatchToSignalBlock(raw, options, { shareTimestamps: true });
  assert.notStrictEqual(owned.bridge.timestamps, raw.timestamps);
  assert.deepEqual(owned.bridge.timestamps, raw.timestamps);
  assert.strictEqual(shared.bridge.timestamps, raw.timestamps);
  for (const [index, channel] of shared.channels.entries()) {
    assert.deepEqual(channel.values, Float64Array.from([...numeric[index]].map(Number)));
    assert.notStrictEqual(channel.values.buffer, numeric[index].buffer);
    assert.equal(channel.label, 'Native row');
  }
});
test('irregular and out-of-order times require explicit resampling',()=>{
  const b=batch();for(const times of [[10,10.004,10.009],[10,10.004,10.003]]){b.timestamps=new Float64Array(times);assert.throws(()=>bridgeBatchToSignalBlock(b,{channels:['eeg'],sampleRateHz:250,toleranceMs:.1,originSeconds:10}),/Irregular/);}
});
test('markers and unsafe int64 values never enter floating point DSP implicitly',()=>{
  const b=batch(),policy={channels:['eeg'],sampleRateHz:250,toleranceMs:.01,originSeconds:10};b.channels[0].values=['a','b','c'];assert.throws(()=>bridgeBatchToSignalBlock(b,policy),/numeric/);
  b.channels[0].values=new BigInt64Array([9223372036854775800n,1n,2n]);assert.throws(()=>bridgeBatchToSignalBlock(b,policy),/Unsafe/);
});
test('processing metadata survives the binary frame and gaps reset actual filter state',()=>{
  const processor=new SignalProcessor({channels:{eeg:[{type:'moving-average',samples:2}]}}),policy={channels:['eeg'],sampleRateHz:250,toleranceMs:.01,originSeconds:10};
  const b=batch();b.channels[0].label='EEG electrode';processor.process(bridgeBatchToSignalBlock(b,policy));b.sequence=1;b.timestamps=new Float64Array([11,11.004,11.008]);const output=processor.process(bridgeBatchToSignalBlock(b,policy));assert.equal(output.processing.resetReason,'clock-gap');
  b.processing=output.processing;b.channels=output.channels;const decoded=decodeBridgeMessage(encodeBridgeMessage({id:1,batch:b})).batch!;assert.deepEqual(decoded.processing,output.processing);assert.equal(decoded.channels[0].label,'EEG electrode');
});
