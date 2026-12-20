import test from 'node:test';
import assert from 'node:assert/strict';
import { createWearClient } from '../dist/local/wear/index.js';
import { wearDevice } from '../dist/local/wear/device.js';
import { createHealthApi } from '../dist/api/index.js';

/** Synthetic companion RPC,not a paired Watch2/2 Pro or a Xiaomi sensor capture. */
function fixture() {
  const calls = [], streams = ['android.accelerometer'];
  const bridge = {
    nodes: async () => ({ nodes: [{ id: 'selected-watch', name: 'Unverified host selection', nearby: true }, { id: 'far-watch', name: 'Other', nearby: false }] }),
    exchange: async ({ request }) => {
      calls.push(request);
      const base = { version: 1, ok: true, sessionId: request.sessionId };
      if (request.op === 'capabilities') return { ...base, armed: true, samsung: 'sdk-not-installed', streams: [{ id: 'android.accelerometer', provider: 'android', mode: 'continuous', permission: 'granted', nominalRateHz: null, channels: [{ key: 'x', unit: 'm/s2' }] }] };
      if (request.op === 'read') return { ...base, readIndex: request.readIndex, batch: { sessionId: request.sessionId, stream: streams.shift() ?? 'android.accelerometer', sequence: request.readIndex, sampleSequence: request.readIndex, droppedSamples: 2, clock: 'android-elapsed-realtime-ns', timestamps: ['9223372036854775800'], channels: [{ key: 'x', unit: 'm/s2', values: [0] }], extras: [{ accuracy: 0 }] } };
      return { ...base, discardedQueuedSamples: 3, unacknowledgedSamples: 1 };
    },
  };
  return { calls, streams, client: createWearClient(bridge), setup: { nodeId: 'selected-watch', streams: ['android.accelerometer'], source: { targetUserId: 'owner', deviceId: 'selected-watch', connectionId: 'live', transport: 'wear-data-layer' } } };
}

test('existing Wear route keeps explicit nearby selection and discovered Android capability before sampling', async () => {
  const f = fixture();assert.equal(f.calls.length, 0);assert.equal((await f.client.devices()).length, 1);
  const caps = await f.client.capabilities('selected-watch');assert.equal(caps.armed, true);assert.equal(caps.streams[0].provider, 'android');assert.equal(caps.streams[0].permission, 'granted');assert.equal(f.calls.some(c => c.op === 'start'), false);
});
test('common Wear reads preserve exact monotonic ticks,zero,accuracy,drop counters and close report', async () => {
  const f = fixture(), d = createHealthApi({ watch: wearDevice(f.client, { accelerometer: ['android.accelerometer'] }) }).device('watch');await d.start(f.setup);
  const r = await d.getAccelerometer();assert.equal(r.status, 'ok');assert.equal(r.raw, r.data.accelerometer);assert.equal(r.raw.timestamps[0], 9223372036854775800n);assert.equal(r.raw.channels[0].values[0], 0);assert.equal(r.raw.valid[0][0], 1);assert.equal(r.raw.extras[0].accuracy, 0);assert.equal(r.raw.droppedSamples, 2);assert.equal(r.raw.clock, 'android-elapsed-realtime-ns');
  assert.equal(typeof d.api.connection().read, 'function');await d.disconnect();assert.deepEqual(d.api.lastCloseResult, { discardedQueuedSamples: 3, unacknowledgedSamples: 1 });assert.equal(f.calls.filter(c => c.op === 'stop').length, 1);
});
test('multi-stream common reads visibly count skipped batches; native session remains available for custom dispatch', async () => {
  const f = fixture();f.streams.unshift('android.gyroscope');f.setup.streams.push('android.gyroscope');
  const d = createHealthApi({ watch: wearDevice(f.client, { accelerometer: ['android.accelerometer'], gyroscope: ['android.gyroscope'] }) }).device('watch');await d.start(f.setup);
  assert.equal((await d.getAccelerometer()).raw.stream, 'android.accelerometer');assert.equal(d.api.stats().ignored, 1);assert.equal(d.api.stats().pulls, 2);await d.disconnect();
});
