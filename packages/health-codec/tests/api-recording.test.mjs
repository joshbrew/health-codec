import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createHealthApi,
  healthReady,
  healthReading,
  createSampleBuffer,
  readHealthWindow,
} from 'health-codec/api';
import { callbackDevice } from '../dist/api/callback.js';
import { connectHealthServer } from 'health-codec/api/remote';

const point = (timeMs, value) => ({ clockId: 'watch', timeMs, value });
const block = (startTimeMs, sampleRateHz, values) => ({
  clockId: 'watch',
  startTimeMs,
  sampleRateHz,
  channels: [{ key: 'red', unit: 'counts', values }],
});
function source(stream, metric = 'ppg') {
  return createHealthApi({
    sensor: {
      id: 'test',
      transport: 'file',
      setup: () => healthReady({}),
      streams: { [metric]: stream },
    },
  });
}

test('one time window, separate rates, irregular and duplicate times, no guessed clock alignment', () => {
  const ppg = createSampleBuffer({ capacity: 8 }),
    motion = createSampleBuffer({ capacity: 6 });
  ppg.push(block(0, 100, new Uint16Array([1, 2, 3, 4])));
  ppg.push(block(40, 50, [5, 6, 7, 8]));
  for (const t of [0, 30, 30, 91, 25]) motion.push(point(t, t * 2));
  const window = readHealthWindow(
    { ppg, motion },
    { clockId: 'watch', fromMs: 20, toMs: 80 },
  );
  assert.deepEqual([...window.ppg.timestampsMs], [20, 30, 40, 60]);
  assert.deepEqual([...window.ppg.sampleRatesHz], [100, 100, 50, 50]);
  assert.deepEqual([...window.motion.timestampsMs], [30, 30, 25]);
  assert.equal(motion.stats().outOfOrder, 1);
  const before = motion.read();
  motion.push(point(5, 7));
  assert.deepEqual([...motion.read({ cursor: before.nextCursor }).timestampsMs], [5]);
  assert.throws(
    () => readHealthWindow({ ppg, motion }, { clockId: 'utc', fromMs: 0, toMs: 1 }),
    /Clock/,
  );
  assert.equal(motion.latest(1).channels[0].values[0], 7);
});

test('fixed allocation survives large packets, wrapping and reuse without retaining driver arrays', () => {
  const ring = createSampleBuffer({ capacity: 5, precision: 'float32', maxBytes: 100 });
  const raw = new Int16Array([0, 1, 2, 3, 4, 5, 6, 7]);
  ring.push(block(0, 250, raw));
  raw.fill(0);
  const batch = ring.read({ cursor: 0 });
  assert.equal(batch.missed, 3);
  assert.deepEqual([...batch.channels[0].values], [3, 4, 5, 6, 7]);
  assert.equal(ring.stats().bytes, 100);
  assert.ok(batch.channels[0].values instanceof Float32Array);
  ring.push(block(32, 250, [8, 9]));
  const next = ring.read({ cursor: batch.nextCursor }, batch);
  assert.equal(next.count, 2);
  assert.equal(next.timestampsMs, batch.timestampsMs);
  assert.deepEqual([...next.timestampsMs.slice(0, next.count)], [32, 36]);
  const old = ring.read();
  assert.throws(() => ring.push({ ...block(40, 250, [1]), clockId: 'other' }));
  assert.throws(() =>
    ring.push({
      ...block(40, 250, [1]),
      channels: [{ key: 'red', unit: 'mV', values: [1] }],
    }),
  );
  assert.throws(() =>
    ring.push({
      clockId: 'watch',
      channels: block(0, 10, [1]).channels,
      timestampsMs: [NaN],
    }),
  );
  assert.throws(() => ring.push(block(40, 250, ['missing'])));
  assert.throws(() => createSampleBuffer({ capacity: 5, maxBytes: 100 }));
  assert.deepEqual(ring.read(), old);
  assert.deepEqual([...old.channels[0].values], [5, 6, 7, 8, 9]);
});

test('batchSize counts sample frames across packet boundaries, preserves channel order and flushes the tail', async () => {
  const api = source(async function* () {
    for (const indices of [[0, 1], [2, 3, 4, 5], [6]]) {
      yield healthReading({
        streamId: 'inlet',
        clockId: 'lsl',
        sampleRateHz: 0,
        timestamps: Float64Array.from(indices, (i) => i * 0.125),
        channels: [
          { key: 'a', values: Int16Array.from(indices) },
          { key: 'b', values: Float32Array.from(indices, (i) => -i) },
        ],
      });
    }
  }, 'eeg');
  const device = await api.start('sensor');
  const batches = [];
  const recording = device.record('eeg', {
    capacity: 12,
    batchSize: 3,
    onBatch: (batch) => {
      batches.push(batch);
    },
  });
  assert.deepEqual(await recording.done, { reason: 'done' });
  assert.deepEqual(
    batches.map((b) => b.count),
    [3, 3, 1],
  );
  assert.deepEqual([...batches[1].timestampsMs], [375, 500, 625]);
  assert.deepEqual([...batches[1].channels[1].values], [-3, -4, -5]);
  assert.deepEqual(await recording.getBatch(), batches[0]);
  assert.deepEqual([...(await recording.getBatch(2)).channels[0].values], [3, 4]);
  assert.deepEqual([...(await recording.getBatch()).channels[0].values], [5, 6]);
  assert.equal(await recording.getBatch(), undefined);
  const replay = [];
  for await (const batch of recording.batches(4)) replay.push(...batch.channels[0].values);
  assert.deepEqual(replay, [0, 1, 2, 3, 4, 5, 6]);
  await api.close();
});

test('getBatch waits for independent signals and spans packets without opening extra streams', async (t) => {
  const gate = Promise.withResolvers();
  let opens = 0;
  const api = createHealthApi({
    watch: {
      id: 'watch',
      transport: 'file',
      setup: () => healthReady({}),
      streams: {
        async *ppg() {
          opens++;
          yield healthReading(block(0, 100, [1, 2]));
          await gate.promise;
          yield healthReading(block(20, 100, [3, 4]));
        },
      },
    },
    strap: {
      id: 'strap',
      transport: 'file',
      setup: () => healthReady({}),
      streams: {
        async *heartRate() {
          opens++;
          yield healthReading({ hr: 70, timestamp: 37, source: { service: 'heart_rate' } });
        },
      },
    },
  });
  t.after(() => {
    gate.resolve();
    return api.close();
  });
  const ppg = (await api.start('watch')).record('ppg', { batchSize: 3 });
  const hr = (await api.start('strap')).record('heartRate');
  const first = ppg.getBatch();
  const second = hr.getBatch(1);
  assert.deepEqual([...(await second).channels[0].values], [70]);
  await assert.rejects(ppg.getBatch(), /previous getBatch/);
  gate.resolve();
  const [optical, pulse] = await Promise.all([first, second]);
  assert.deepEqual([...optical.timestampsMs], [0, 10, 20]);
  assert.deepEqual([...pulse.timestampsMs], [37]);
  assert.equal(optical.clockId, 'watch');
  assert.equal(pulse.clockId, 'unix:host');
  assert.deepEqual([...(await ppg.getBatch()).channels[0].values], [4]);
  assert.equal(await hr.getBatch(), undefined);
  assert.equal(opens, 2);
});

test('getBatch cancels one wait, keeps unread samples and flushes a timed partial', async (t) => {
  const paused = Promise.withResolvers();
  const api = source(async function* (_, context) {
    yield healthReading(point(15, 9));
    paused.resolve();
    await new Promise((resolve) => context.signal.addEventListener('abort', resolve, { once: true }));
  });
  const rec = (await api.start('sensor')).record('ppg', { capacity: 4, maxWaitMs: 5 });
  t.after(async () => {
    await rec.stop();
    await api.close();
  });
  const cancel = new AbortController();
  const read = rec.getBatch(2, { signal: cancel.signal, maxWaitMs: 30000 });
  await paused.promise;
  cancel.abort();
  await assert.rejects(read, { name: 'AbortError' });
  await assert.rejects(rec.getBatch(1, { signal: cancel.signal }), { name: 'AbortError' });
  await assert.rejects(rec.getBatch(5), RangeError);
  await assert.rejects(rec.getBatch(1, { maxWaitMs: 0 }), RangeError);
  assert.deepEqual([...(await rec.getBatch()).channels[0].values], [9]);
  const waiting = rec.getBatch();
  await rec.stop();
  assert.equal(await waiting, undefined);
});

test('getBatch reports rollover once and resumes from the oldest retained sample', async () => {
  const api = source(async function* () {
    yield healthReading(block(0, 100, [1, 2, 3, 4, 5]));
  });
  const rec = (await api.start('sensor')).record('ppg', { capacity: 3 });
  await rec.done;
  const first = await rec.getBatch(2);
  assert.equal(first.missed, 2);
  assert.deepEqual([...first.channels[0].values], [3, 4]);
  const last = await rec.getBatch();
  assert.equal(last.missed, 0);
  assert.deepEqual([...last.channels[0].values], [5]);
  await api.close();
});

test('one driver credit, reused native memory and a blocked batch callback do not block recording', async () => {
  let events;
  const driver = callbackDevice({
    id: 'test',
    transport: 'serial',
    maxBufferedReadings: 1,
    retainedBytes: (r) => r.byteLength,
    routes: { ppg: { select: (r) => r } },
    connect: async (_, callbacks) => {
      events = callbacks;
      return {
        closed: false,
        close() {
          this.closed = true;
        },
      };
    },
  });
  const api = createHealthApi({ sensor: driver }),
    device = await api.start('sensor');
  const gate = Promise.withResolvers(),
    started = Promise.withResolvers(),
    results = [];
  const recording = device.record('ppg', {
    capacity: 6,
    batchSize: 2,
    select: (data) => block(data[0] * 10, 100, data),
    async onBatch(batch) {
      results.push(batch);
      started.resolve();
      await gate.promise;
    },
  });
  const raw = new Uint16Array(2);
  for (let i = 0; i < 12; i += 2) {
    raw.set([i, i + 1]);
    await events.push(raw);
    if (i === 0) await started.promise;
  }
  assert.equal(results.length, 1);
  assert.deepEqual([...results[0].channels[0].values], [0, 1]);
  assert.deepEqual([...recording.latest(2).channels[0].values], [10, 11]);
  assert.equal(device.api.bufferStats().retainedBytes, 0);
  gate.resolve();
  assert.deepEqual(await recording.stop(), { reason: 'stopped' });
  assert.deepEqual(
    results.map((b) => b.missed),
    [0, 4, 0, 0],
  );
  assert.equal(recording.stats().total, 12);
  await api.close();
});

test('subscribe delivers decoded values, preserves raw and stops when requested', async () => {
  let closed = 0;
  const api = source(async function* () {
    try {
      yield healthReading({ hr: 70 }, 'bytes');
      yield healthReading({ hr: 71 });
    } finally {
      closed++;
    }
  }, 'heartRate');
  const device = await api.start('sensor'),
    values = [];
  const sub = device.subscribe('heartRate', {
    onData(data, reading) {
      values.push(data.hr, reading.raw);
      return false;
    },
    onStop(result) {
      values.push(result.reason);
    },
  });
  assert.equal((await sub.done).reason, 'stopped');
  assert.deepEqual(values, [70, 'bytes', 'stopped']);
  assert.equal(closed, 1);
  await api.close();
});

test('standard strap uses receipt times, maxWaitMs flushes even if the next packet never arrives', async () => {
  const api = source(async function* (_, context) {
    yield healthReading({ hr: 72, timestamp: 0, source: { service: 'heart_rate' } });
    await new Promise((resolve) =>
      context.signal.addEventListener('abort', resolve, { once: true }),
    );
  }, 'heartRate');
  const device = await api.start('sensor');
  const recording = device.record('heartRate', {
    batchSize: 20,
    maxWaitMs: 5,
    onBatch: () => false,
  });
  assert.equal((await recording.done).reason, 'stopped');
  assert.equal(recording.latest(1).channels[0].unit, 'bpm');
  assert.deepEqual([...recording.read().timestampsMs], [0]);
  await api.close();
});

test('recording reports errors, cleans up and ends readers without inventing samples', async () => {
  const calls = [];
  const api = source(async function* () {
    yield healthReading(point(1, 4));
    yield healthReading({ unexpected: true });
  });
  const d = await api.start('sensor');
  assert.throws(() => d.record('ppg', { batchSize: 4, capacity: 3 }), /Batch size/);
  const r = d.record('ppg', {
    onError: (e) => calls.push(e.message),
    onStop: (end) => calls.push(end.reason),
  });
  assert.equal((await r.done).reason, 'error');
  assert.match(calls[0], /select/);
  assert.equal(calls[1], 'error');
  assert.equal(r.read().count, 1);
  assert.deepEqual([...(await r.getBatch()).channels[0].values], [4]);
  await assert.rejects(r.getBatch(), /select/);
  const other = d.record('eeg', {});
  assert.equal((await other.done).error.status, 'unsupported');
  await api.close();
});

test('mixed-rate playback requires selection and preserves file timing and raw channels', async () => {
  const file = {
    clockId: 'edf-recording-seconds:fixture',
    onsetSeconds: 2.5,
    channels: [
      { signal: { index: 0, sampleRateHz: 2 }, digital: Int16Array.of(4, 5) },
      { signal: { index: 1, sampleRateHz: 1 }, digital: Int16Array.of(6) },
    ],
  };
  const api = source(async function* (request) {
    assert.equal(request.channel, 0);
    yield healthReading(file);
    yield healthReading({ ...file, channels: [], done: true });
  }, 'eeg');
  const device = await api.start('sensor');
  const request = { channel: 0 };
  const rejected = await device.record('eeg', {}, request).done;
  assert.equal(rejected.reason, 'error');
  assert.match(rejected.error.message, /one sample rate/);

  const recording = device.record(
    'eeg',
    {
      select(data, reading) {
        if (data.done) return;
        assert.equal(reading.raw.channels[1].digital[0], 6);
        const channel = data.channels[0];
        return {
          clockId: data.clockId,
          startTimeMs: data.onsetSeconds * 1000,
          sampleRateHz: channel.signal.sampleRateHz,
          channels: [{ key: 'eeg', values: channel.digital }],
        };
      },
    },
    request,
  );
  const empty = recording.read();
  assert.deepEqual(await recording.done, { reason: 'done' });
  const batch = recording.read({ cursor: empty.nextCursor }, empty);
  assert.deepEqual([...batch.timestampsMs], [2500, 3000]);
  assert.deepEqual([...batch.channels[0].values], [4, 5]);
  await api.close();
});

test('remote record keeps callbacks local and aborts a pending request, then releases the stream', async () => {
  const calls = [],
    waiting = Promise.withResolvers();
  const api = await connectHealthServer({
    async request(command, { signal } = {}) {
      calls.push(command);
      if (command.operation === 'list')
        return {
          subject: 'test',
          targetUserId: 'owner',
          devices: [
            {
              source: { id: 'test', handleId: 'sensor', transport: 'lsl' },
              capabilities: {
                read: [],
                stream: ['eeg'],
                commands: [],
                login: false,
                refresh: false,
              },
            },
          ],
        };
      if (command.operation === 'stream.open') return 'stream-1';
      if (command.operation === 'stream.next' && !waiting.sent) {
        waiting.sent = true;
        return {
          done: false,
          value: { status: 'ok', data: { eeg: block(1000, 2, [1, 2, 3]) } },
        };
      }
      if (command.operation === 'stream.next') {
        waiting.resolve();
        return new Promise((_, reject) =>
          signal.addEventListener('abort', () => reject(Error('abort')), { once: true }),
        );
      }
    },
    async close() {},
  });
  const received = [];
  const recording = api.device('sensor').record(
    'eeg',
    {
      capacity: 10,
      batchSize: 2,
      onBatch(batch) {
        received.push([...batch.timestampsMs]);
      },
    },
    { preset: 1 },
  );
  await waiting.promise;
  assert.deepEqual([...(await recording.getBatch()).timestampsMs], [1000, 1500]);
  const tail = recording.getBatch();
  assert.equal((await recording.stop()).reason, 'stopped');
  assert.deepEqual([...(await tail).timestampsMs], [2000]);
  assert.equal(await recording.getBatch(), undefined);
  assert.deepEqual(received, [[1000, 1500], [2000]]);
  assert.deepEqual(calls[1].request, { preset: 1 });
  assert.equal(calls.at(-1).operation, 'stream.return');
  await api.close();
});
