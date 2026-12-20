import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { dirname,join } from 'node:path';
import { existsSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { createHealthApi } from 'health-codec/api';
import { decodeBridgeMessage } from 'health-codec/bridges';
import { brainFlowDevice,lslDevice } from '../src/api.mjs';
import { createBrainFlowSession,createLslOutlet,createLslSession,resolveLslStreams } from '../src/index.mjs';
import { loadLsl } from '../src/lsl.mjs';
const require=createRequire(import.meta.url);
const lsl=process.env.HEALTH_CODEC_LSL_LIBRARY??fileURLToPath(new URL('../../../.temp/health-codec-native-sdks/liblsl-1.17.7/liblsl-1.17.7-Win_amd64/bin/lsl.dll',import.meta.url));
const brainflow=process.env.HEALTH_CODEC_BRAINFLOW_LIBRARY??join(dirname(require.resolve('brainflow/package.json')),'brainflow/lib',process.platform==='win32'?'BoardController.dll':process.platform==='darwin'?'libBoardController.dylib':'libBoardController.so');
const source={targetUserId:'synthetic-participant',connectionId:'native-test',deviceId:'synthetic-device',transport:'native-test'};
test('real BrainFlow synthetic board acquires through isolated native ABI host',{skip:!existsSync(brainflow),timeout:20000},async()=>{
  const session=createBrainFlowSession({libraryPath:brainflow,source,boardId:-1,batchSamples:16,capacitySamples:256});
  try {
    const {descriptors}=await session.ready; assert.equal(descriptors[0].kind,'brainflow'); assert.equal(descriptors[0].sampleRateHz,250);
    await delay(150); const batch=await session.read(); assert.ok(batch); assert.equal(batch.timestamps.length,16); assert.equal(batch.channels.length,descriptors[0].channels.length); assert.ok(batch.timestamps.every(t=>t>1e9)); assert.equal(batch.native.droppedSamples,null);
    assert.equal((await session.insertMarker(17)).inserted,true);
    assert.deepEqual(await session.close(),{forced:false});
  } finally { await session.close(); }
});
for(const [format,Constructor,values] of [['float32',Float32Array,[1.25,-2.5,3.75]],['double64',Float64Array,[.123456789012345,Infinity,NaN]],['int8',Int8Array,[-128,127,0]],['int16',Int16Array,[-32768,32767,0]],['int32',Int32Array,[-2147483648,2147483647,0]],['int64',BigInt64Array,[9223372036854775800n,-9223372036854775800n,42n]],['string',Array,['','embedded\0null','β marker']]]) {
  test(`real liblsl ${format} outlet/discovery/inlet preserves samples and original times`,{skip:!existsSync(lsl),timeout:25000},async()=>{
    const sourceId=`health-codec-test-${randomUUID()}`;
    const outlet=createLslOutlet({libraryPath:lsl,source,outlet:{name:'health-codec synthetic test',type:'HealthCodecTest',sourceId,format,sampleRateHz:0,channels:[{key:'marker',label:'Test channel',unit:'code'}]}});
    let inlet;
    try {
      const ready=await outlet.ready;
      const found=await resolveLslStreams({libraryPath:lsl,selector:{property:'source_id',value:sourceId},resolveTimeoutMs:2000}); assert.equal(found.length,1);
      inlet=createLslSession({libraryPath:lsl,source,selector:{property:'uid',value:found[0].id},batchSamples:16,capacitySamples:256,includeXml:true});
      const info=await inlet.ready; assert.equal(info.descriptors[0].channels[0].label,'Test channel'); assert.equal(info.descriptors[0].channels[0].unit,'code');
      assert.match(info.descriptors[0].metadata.xml,/<label>Test channel<\/label>/);
      const time=await outlet.clock(), timestamps=Float64Array.from([time,time+.001,time+.004]);
      const batch={source,streamId:'test-push',sequence:0,sampleRateHz:0,clockId:ready.descriptors[0].clockId,timestamps,channels:[{key:'marker',unit:'code',values:format==='string' ? values : new Constructor(values)}],native:{bufferedSamples:0,capacitySamples:256,atCapacity:false,droppedSamples:null}};
      assert.equal((await outlet.push(batch)).samples,3);
      let received; for(let attempt=0;attempt<30;attempt++) {received=await inlet.read();if(received)break;await delay(20);}
      assert.ok(received,'real native inlet receives outlet'); assert.deepEqual([...received.timestamps],[...timestamps]); assert.deepEqual([...received.channels[0].values],values);
      const correction=await inlet.clockCorrection(); assert.ok(Number.isFinite(correction.offsetSeconds)); assert.ok(correction.uncertaintySeconds>=0);
    } finally {if(inlet)await inlet.close();await outlet.close();}
  });
}
test('blocking native resolution is deadline-bounded while the Node event loop stays responsive',{skip:!existsSync(lsl),timeout:5000},async()=>{
  let ticks=0;const timer=setInterval(()=>ticks++,10),start=performance.now();
  try{await assert.rejects(resolveLslStreams({libraryPath:lsl,selector:{property:'source_id',value:randomUUID()},resolveTimeoutMs:5000,timeoutMs:150}),/deadline/);assert.ok(ticks>=2);assert.ok(performance.now()-start<1500);}finally{clearInterval(timer);}
});
test('native LSL discovery treats quoted names literally and refuses ambiguous inlet selection',{skip:!existsSync(lsl),timeout:12000},async()=>{
  const name = `Clinician's "signal" ${randomUUID()}`;
  const makeOutlet = () => createLslOutlet({libraryPath:lsl,source,outlet:{name,type:'HealthCodecTest',sourceId:randomUUID(),
    format:'float32',sampleRateHz:0,channels:[{key:'signal',unit:'uV'}]}});
  const outlets = [makeOutlet(), makeOutlet()];
  let inlet;
  try {
    await Promise.all(outlets.map(outlet=>outlet.ready));
    const selector = {property:'name',value:name};
    const found = await resolveLslStreams({libraryPath:lsl,selector,resolveTimeoutMs:1000});
    assert.equal(found.length,2);
    assert.ok(found.every(entry=>entry.name===name));
    assert.notEqual(found[0].id,found[1].id);
    const ambiguous = createLslSession({libraryPath:lsl,source,selector,resolveTimeoutMs:1000});
    try { await assert.rejects(ambiguous.ready,/ambiguous/); } finally { await ambiguous.close(); }
    inlet = createLslSession({libraryPath:lsl,source,selector:{property:'uid',value:found[0].id}});
    assert.equal((await inlet.ready).descriptors[0].id,found[0].id);
  } finally {
    await Promise.allSettled([inlet?.close(),...outlets.map(outlet=>outlet.close())]);
  }
});
test('native idle lease releases an unread synthetic board',{skip:!existsSync(brainflow),timeout:6000},async()=>{
  const session=createBrainFlowSession({libraryPath:brainflow,source,boardId:-1,leaseMs:1000});
  try{await session.ready;await delay(1800);assert.equal(session.closed,true);await assert.rejects(session.read(),/closed/);}finally{await session.close();}
});
test('caller batches remain owned after the next native buffer reuse and read requests cannot queue',{skip:!existsSync(brainflow),timeout:6000},async()=>{
  const session=createBrainFlowSession({libraryPath:brainflow,source,boardId:-1,batchSamples:8});
  try{await session.ready;await delay(80);const first=await session.read(),snapshot=first.channels[1].values.slice();await delay(80);const pending=session.read();await assert.rejects(session.read(),/already pending/);const second=await pending;assert.ok(second.sequence>first.sequence);assert.deepEqual(first.channels[1].values,snapshot);}finally{await session.close();}
});
test('optional DSP runs inside the native acquisition host and labels its transforms',{skip:!existsSync(lsl),timeout:15000},async()=>{
  const sourceId=`health-codec-dsp-${randomUUID()}`;
  const outlet=createLslOutlet({libraryPath:lsl,source,outlet:{name:'Native DSP synthetic fixture',type:'HealthCodecTest',sourceId,format:'float32',sampleRateHz:250,channels:[{key:'x',label:'EEG electrode',unit:'uV'}]}});let inlet;
  try{
    const ready=await outlet.ready,found=await resolveLslStreams({libraryPath:lsl,selector:{property:'source_id',value:sourceId}});
    inlet=createLslSession({libraryPath:lsl,source,selector:{property:'uid',value:found[0].id},processing:{filters:{channels:{'channel:0':[{type:'affine',scale:.001,outputUnit:'mV'}]}},timing:{'*':{channels:['channel:0'],sampleRateHz:250,toleranceMs:.1,originSeconds:0}}}});await inlet.ready;
    const now=await outlet.clock(),timestamps=new Float64Array([now,now+.004]);
    await outlet.push({source,streamId:'fixture',sequence:0,sampleRateHz:250,clockId:ready.descriptors[0].clockId,timestamps,channels:[{key:'x',unit:'uV',values:new Float32Array([1,2])}],native:{bufferedSamples:0,capacitySamples:4096,atCapacity:false,droppedSamples:null}});
    let result;for(let i=0;i<20;i++){result=await inlet.read();if(result)break;await delay(20);}
    assert.deepEqual([...result.timestamps],[...timestamps]);assert.deepEqual([...result.channels[0].values],[.001,.002]);assert.equal(result.channels[0].unit,'mV');assert.equal(result.channels[0].label,'EEG electrode');assert.deepEqual(result.processing.transformedChannels,['channel:0']);assert.equal(result.processing.resetReason,'initial');
  }finally{if(inlet)await inlet.close();await outlet.close();}
});
test('paired native LSL reads keep the complete batch and share DSP state with plain reads and common streams', {
  skip: !existsSync(lsl), timeout: 15000,
}, async () => {
  const sourceId = 'native-paired-' + randomUUID();
  const outlet = createLslOutlet({ libraryPath: lsl, source, outlet: {
    name: 'Native paired DSP fixture', type: 'HealthCodecTest', sourceId, format: 'float32', sampleRateHz: 250,
    channels: [{ key: 'x', label: 'Waveform', unit: 'uV' }, { key: 'aux', unit: 'count' }],
  } });
  const device = createHealthApi({ inlet: lslDevice(['eeg'], { preserveRaw: true }) }).device('inlet');
  try {
    const { descriptors: [publisher] } = await outlet.ready;
    const [selected] = await resolveLslStreams({ libraryPath: lsl, selector: { property: 'source_id', value: sourceId } });
    const setup = await device.setup({
      libraryPath: lsl, source, selector: { property: 'uid', value: selected.id }, batchSamples: 1,
      processing: {
        filters: { channels: { 'channel:0': [{ type: 'moving-average', samples: 2 },
          { type: 'affine', scale: 0.001, outputUnit: 'mV' }] } },
        timing: { '*': { channels: ['channel:0'], sampleRateHz: 250, toleranceMs: 0.1, originSeconds: 0 } },
      },
    });
    assert.equal(setup.status, 'ready');
    const session = device.api.connection();
    assert.equal(await session.readWithRaw(), null);
    const start = await outlet.clock() - 0.02;
    const timestamps = Float64Array.from([0, 1, 2, 3, 4], i => start + i / 250);
    await outlet.push({
      source, streamId: sourceId, sequence: 0, sampleRateHz: 250, clockId: publisher.clockId, timestamps,
      channels: [{ key: 'x', unit: 'uV', values: Float32Array.of(2, 4, 8, 16, 32) },
        { key: 'aux', unit: 'count', values: Float32Array.of(101, 102, 103, 104, 105) }],
      native: { bufferedSamples: 0, capacitySamples: 4096, atCapacity: false, droppedSamples: null },
    });
    const first = await device.getEeg();
    assert.equal(first.status, 'ok');
    const plain = await session.read();
    assert.ok(plain);
    assert.equal(plain.sequence, 1);
    assert.deepEqual(plain.channels[0].values, Float64Array.of(0.003));
    const third = await session.readWithRaw();
    const stream = device.stream('eeg');
    const { value: fourth } = await stream.next();
    await stream.return();
    assert.equal(fourth.status, 'ok');
    for (const [index, pair, filtered] of [
      [0, { raw: first.raw, processed: first.data.eeg }, 0.002],
      [2, third, 0.006],
      [3, { raw: fourth.raw, processed: fourth.data.eeg }, 0.012],
    ]) {
      assert.ok(pair.processed);
      assert.equal(pair.raw.sequence, index);
      assert.deepEqual(pair.raw.timestamps, Float64Array.of(timestamps[index]));
      assert.strictEqual(pair.raw.timestamps, pair.processed.timestamps);
      assert.equal(pair.raw.clockId, pair.processed.clockId);
      assert.deepEqual(pair.raw.channels.map(channel => channel.values),
        [Float32Array.of(2 ** (index + 1)), Float32Array.of(101 + index)]);
      assert.equal(pair.raw.channels[0].unit, 'uV');
      assert.deepEqual(pair.processed.channels, [
        { key: 'channel:0', label: 'Waveform', unit: 'mV', values: Float64Array.of(filtered) },
      ]);
      assert.equal(pair.processed.processing.resetReason, index ? undefined : 'initial');
    }
    const [rawFrame, processedFrame] = await session.readFramesWithRaw();
    const legacyRaw = decodeBridgeMessage(rawFrame);
    const legacyFiltered = decodeBridgeMessage(processedFrame);
    assert.equal(legacyRaw.id, legacyFiltered.id);
    assert.equal(legacyRaw.hasProcessed, true);
    assert.deepEqual(legacyRaw.batch.timestamps, Float64Array.of(timestamps[4]));
    assert.deepEqual(legacyFiltered.batch.timestamps, legacyRaw.batch.timestamps);
    assert.deepEqual(legacyFiltered.batch.channels[0].values, Float64Array.of(0.024));
    await device.disconnect();
    assert.deepEqual(device.api.lastCloseResult, { forced: false });
  } finally {
    try { await device.disconnect(); }
    finally { await outlet.close(); }
  }
});
test('BrainFlow common paired reads expose full preset rows and selected host-processed rows', {
  skip: !existsSync(brainflow), timeout: 10000,
}, async () => {
  const board = createHealthApi({
    board: brainFlowDevice({ eeg: { preset: 0, channels: ['row:1'] } }, { preserveRaw: true }),
  }).device('board');
  const params = { libraryPath: brainflow, source, boardId: -1, batchSamples: 1,
    channels: { 0: { 1: { unit: 'uV' } } } };
  try {
    assert.equal((await board.setup({
      ...params,
      processing: { filters: { channels: {} }, timing: {
        '*': { channels: ['row:2'], sampleRateHz: 250, toleranceMs: 0.1, originSeconds: 0 },
      } },
    })).status, 'source-error');
    assert.equal((await board.setup({
      ...params,
      processing: { filters: { channels: { 'row:1': [{ type: 'affine', scale: 0.001, outputUnit: 'mV' }] } },
        timing: { '*': { channels: ['row:1'], sampleRateHz: 250, toleranceMs: 0.1, originSeconds: 0 } } },
    })).status, 'ready');
    const reading = await board.getEeg();
    assert.equal(reading.status, 'ok');
    assert.equal(reading.raw.channels.length, 32);
    assert.strictEqual(reading.raw.timestamps, reading.data.eeg.timestamps);
    assert.deepEqual(reading.data.eeg.channels[0].values, Float64Array.of(reading.raw.channels[1].values[0] * 0.001));
    await board.disconnect();
    assert.equal((await board.setup(params)).status, 'ready');
    const direct = board.api.connection();
    let pair;
    for (let attempt = 0; attempt < 20 && !pair; attempt++) {
      pair = await direct.readWithRaw(0);
      if (!pair) await delay(10);
    }
    assert.ok(pair);
    assert.deepEqual(Object.keys(pair), ['raw']);
    assert.equal(pair.raw.channels.length, 32);
    const projected = await board.getEeg();
    assert.equal(projected.status, 'ok');
    assert.strictEqual(projected.raw.channels[1], projected.data.eeg.channels[0]);
  } finally {
    await board.disconnect();
  }
  assert.deepEqual(board.api.lastCloseResult, { forced: false });
});
test('standard third-party LSL streams without channel XML retain explicit unknown units',{skip:!existsSync(lsl),timeout:10000},async()=>{
  // Minimal independent C-API publisher fixture: deliberately omits the adapter's channel metadata.
  const {api}=loadLsl(lsl),sourceId=`health-codec-minimal-${randomUUID()}`;
  const info=api.createInfo('Minimal synthetic source','HealthCodecTest',1,0,1,sourceId),outlet=api.createOutlet(info,0,128,1);api.destroyInfo(info);let inlet;
  try{inlet=createLslSession({libraryPath:lsl,source,selector:{property:'source_id',value:sourceId}});const ready=await inlet.ready;assert.equal(ready.descriptors[0].channels[0].unit,'unknown');assert.equal(ready.descriptors[0].channels[0].label,'Channel 1');}
  finally{if(inlet)await inlet.close();api.destroyOutlet(outlet);}
});
