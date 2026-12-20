import test from "node:test";
import assert from "node:assert/strict";
import {
  createHealthApi,
  healthReady,
  healthReading,
  consumeHealthStream,
} from "../dist/api/index.js";
import { callbackDevice } from "../dist/api/callback.js";

test('a long callback stream holds one batch of credit through slow consumers and releases it on stop', async () => {
  const samples = new Int16Array(1024);
  let events, receiving, completed = 0, nativeClosed = false;
  const definition = callbackDevice({
    id: 'continuous', transport: 'serial', maxBufferedReadings: 1,
    maxBufferedBytes: samples.byteLength, retainedBytes: batch => batch.samples.byteLength,
    routes: { ppg: { select: batch => batch } },
    async connect(_input, callbacks) {
      events = callbacks;
      return { get closed() { return nativeClosed; }, close() { nativeClosed = true; } };
    },
  });
  const health = createHealthApi({ source: definition });
  const device = await health.start('source', {});
  const total = 2048;
  try {
    receiving = consumeHealthStream(device.stream('ppg'), async reading => {
      assert.equal(reading.status, 'ok');
      const sequence = reading.raw.sequence;
      if (sequence % 128 === 0) await new Promise(resolve => setImmediate(resolve));
      assert.equal(completed, sequence);
      assert.equal(device.api.bufferStats().retainedBytes, samples.byteLength);
      assert.strictEqual(reading.data.ppg.samples, samples);
      return sequence + 1 < total;
    });
    const producing = (async () => {
      for (let sequence = 0; sequence < total; sequence++) {
        await events.push({ sequence, samples });
        completed++;
      }
    })();
    const [summary] = await Promise.all([receiving, producing]);
    assert.deepEqual(summary, { readings: total, reason: 'stopped' });
    assert.deepEqual(device.api.bufferStats(), {
      retainedReadings: 0, retainedBytes: 0, received: total, delivered: total, ignored: 0, discarded: 0,
    });
  } finally {
    await health.close();
  }
  assert.equal(nativeClosed, true);
});
test("explicit long-stream budget permits150s averaged cadence while retaining per-next deadlines", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const definition = {
    id: "averaged",
    transport: "native",
    setup: () => healthReady({}),
    streams: {
      async *heartRate() {
        await new Promise((resolve) => setTimeout(resolve, 150000));
        yield healthReading({ nativeAverageSeconds: 300 });
      },
    },
  };
  const health = createHealthApi(
      { monitor: definition },
      { timeoutMs: 200000 },
    ),
    d = await health.start("monitor");
  const stream = d.stream("heartRate"),
    pending = stream.next();
  await new Promise((resolve) => setImmediate(resolve));
  t.mock.timers.tick(150000);
  const r = await pending;
  assert.equal(r.value.status, "ok");
  assert.equal(r.value.data.heartRate.nativeAverageSeconds, 300);
  await stream.return();
  await health.close();
  t.mock.timers.reset();
});
