import assert from 'node:assert/strict';
import test from 'node:test';
import { createNodeSignalProcessor, BackpressureError } from '../dist/node/index.js';
import { SignalProcessor } from '../dist/processing/index.js';
import { decodePolarPacket } from '../dist/local/polar/index.js';
import { bangleBatchToSignalBlock } from '../dist/local/bangle/index.js';
import { decodeWearBatch, wearBatchToSignalBlock } from '../dist/local/wear/index.js';
const config = { channels: { x: [{ type: 'butterworth-lowpass', frequencyHz: 20, order: 4 }] } };
const block = (sequence = 0, n = 128) => ({ source: { targetUserId: 'p', connectionId: 'c', deviceId: 'd', transport: 'synthetic' }, streamId: 'eeg', sequence, sampleRateHz: 250, startTimeMs: sequence * n * 4, clockId: 'device:1', channels: [{ key: 'x', unit: 'uV', values: Float64Array.from({ length: n }, (_, i) => Math.sin(i)) }] });

test('Wear exact clocks and metadata survive real worker processing without copying raw channel ownership', async () => {
  const batch = decodeWearBatch({sessionId:'s',stream:'android.accelerometer',sequence:0,sampleSequence:8,droppedSamples:2,clock:'android-elapsed-realtime-ns',timestamps:['9223372036814775800','9223372036854775800'],channels:[{key:'x',unit:'m/s2',values:[1,3]}],extras:[{accuracy:3},{accuracy:3}]},block().source,'s');
  const input = wearBatchToSignalBlock(batch,{sequence:0,sampleRateHz:25,toleranceMs:0,channels:['x'],origin:9223372036814775800n});
  const worker = createNodeSignalProcessor({channels:{x:[{type:'moving-average',samples:2}]}});
  try { await worker.ready; const output = await worker.process(input,{transfer:true}); assert.equal(input.channels[0].values.byteLength,0); assert.deepEqual([...output.channels[0].values],[1,2]); assert.deepEqual(output.wear.timestamps,batch.timestamps); assert.equal(output.wear.origin,9223372036814775800n); assert.equal(output.wear.droppedSamples,2); assert.equal(batch.channels[0].values.byteLength,16); }
  finally { worker.close(); }
});
test('real Node worker matches synchronous output and preserves caller data by default', async () => {
  const worker = createNodeSignalProcessor(config); try {
    await worker.ready; const input = block(); const expected = new SignalProcessor(config).process(input);
    const actual = await worker.process(input);
    assert.deepEqual(actual, expected); assert.equal(input.channels[0].values.byteLength, 1024);
    assert.equal(worker.inFlight, 0);
  } finally { worker.close(); }
});

test('Polar decoded raw arrays and exact bigint clock metadata survive real worker processing and transfer', async () => {
  const view = new DataView(new Uint8Array([0, ...new Array(8).fill(0), 0, 1, 0, 0, 255, 255, 255]).buffer);
  view.setBigUint64(1, 599616023171427291n, true);
  const packet = decodePolarPacket(view), worker = createNodeSignalProcessor({ channels: { ecg: [{ type: 'affine', scale: .001, outputUnit: 'mV' }] } });
  try {
    await worker.ready;
    const input = { ...block(), streamId: 'polar:ecg', sampleRateHz: 130, channels: packet.channels, polar: { deviceTimeNs: packet.deviceTimeNs } };
    const actual = await worker.process(input, { transfer: true });
    assert.equal(input.channels[0].values.byteLength, 0); assert.equal(actual.polar.deviceTimeNs, 599616023171427291n);
    assert.deepEqual([...actual.channels[0].values], [.001, -.001]); assert.equal(actual.channels[0].unit, 'mV');
  } finally { worker.close(); }
});

test('timing-checked Bangle samples retain original callback timestamps through a real worker', async () => {
  const timestampsMs = new Float64Array([40,80,120]);
  const input = bangleBatchToSignalBlock({ source: block().source, stream:'ppg', sequence:8, sampleSequence:30, timestampsMs, clockId:'bangle-system:test', receivedTimeMs:1234, invalidValues:0, channels:[{key:'raw',unit:'count',values:new Float64Array([1,2,3])}] }, { sequence:0,sampleRateHz:25,toleranceMs:1,channels:['raw'] });
  const worker = createNodeSignalProcessor({ channels:{raw:[{type:'moving-average',samples:2}]} });
  try { await worker.ready; const output = await worker.process(input,{transfer:true}); assert.equal(input.channels[0].values.byteLength,0); assert.deepEqual([...output.bangle.timestampsMs],[40,80,120]); assert.equal(output.bangle.sampleSequence,30); assert.deepEqual([...output.channels[0].values],[1,1.5,2.5]); assert.equal(timestampsMs.byteLength,24); }
  finally { worker.close(); }
});
test('explicit transfer detaches input; state persists across worker batches and reset/release work', async () => {
  const worker = createNodeSignalProcessor(config); try {
    await worker.ready; const sync = new SignalProcessor(config);
    for (let sequence = 0; sequence < 3; sequence++) {
      const input = block(sequence); const expected = sync.process(input);
      const pending = worker.process(input, { transfer: true }); assert.equal(input.channels[0].values.byteLength, 0);
      assert.deepEqual(await pending, expected);
    }
    await worker.release(block().source, 'eeg'); assert.equal((await worker.process(block())).processing.resetReason, 'initial');
    await worker.reset(); assert.equal((await worker.process(block())).processing.resetReason, 'initial');
  } finally { worker.close(); worker.close(); }
});
test('backpressure rejects without detaching a rejected block; no unbounded queue', async () => {
  const worker = createNodeSignalProcessor(config, { maxInFlight: 1 }); try {
    await worker.ready; const first = worker.process(block(), { transfer: true }), next = block(1);
    await assert.rejects(worker.process(next, { transfer: true }), BackpressureError);
    assert.equal(next.channels[0].values.byteLength, 1024); await first;
    await worker.process(next);
  } finally { worker.close(); }
});
test('worker validates configuration and blocks; errors preserve a usable session', async () => {
  const worker = createNodeSignalProcessor(config); try {
    await worker.ready; const invalid = block(); invalid.sampleRateHz = 30;
    await assert.rejects(worker.process(invalid), /Nyquist/);
    const overlapping = block();
    const first = overlapping.channels[0];
    overlapping.channels.push({ ...first, key: 'y' });
    await assert.rejects(worker.process(overlapping, { transfer: true }), /Overlapping/);
    assert.equal(first.values.byteLength, 1024);
    await worker.process(block());
    const slice = block(1); slice.channels[0].values = new Float64Array(130).subarray(1, 129);
    await assert.rejects(worker.process(slice, { transfer: true }), /whole/);
    await worker.process(slice);
  } finally { worker.close(); }
});
test('startup errors and close reject all pending promises and release worker resources', async () => {
  const invalid = createNodeSignalProcessor({ channels: {}, maxStreams: 0 }); await assert.rejects(invalid.ready, /maxStreams/); assert.equal(invalid.closed, true);
  const worker = createNodeSignalProcessor(config); await worker.ready;
  const pending = worker.process(block()); worker.close(); await assert.rejects(pending, /closed/);
  await assert.rejects(worker.process(block()), /closed/); assert.equal(worker.inFlight, 0);
});
