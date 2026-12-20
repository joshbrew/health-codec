// Run the generated JavaScript against short, in-memory streams.
// Only the local example generator supplies executable code.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { operations } from './driver-operations.mjs';
import {
  createHealthApi,
  healthReading,
  healthReady,
} from '../packages/health-codec/dist/api/index.js';

const AsyncFunction = (async () => {}).constructor;
let count = 0;
async function run(id, factory, key, match, packets, fail = false) {
  const file = new URL(
    '../packages/health-codec/src/integrations/' + id + '/integration.json',
    import.meta.url,
  );
  const handle = JSON.parse(readFileSync(file, 'utf8')).commonHandles.find(
    (h) => h.name === factory,
  );
  const code = [...operations(handle).matchAll(/~~~js\n([\s\S]+?)\n~~~/g)]
    .map((m) => m[1])
    .find(
      (s) =>
        s.includes(match) &&
        (match.includes('getBatch') ||
          !s.includes('await recording.getBatch(')),
    );
  assert(code, factory + ' ' + match);
  const logs = [],
    saved = [],
    errors = [];
  let closed = false;
  const health = createHealthApi({
    sensor: {
      id: 'fixture',
      transport: 'file',
      setup: () => healthReady({}),
      streams: {
        async *[key]() {
          try {
            for (const packet of packets) yield healthReading(packet);
            if (fail) throw new Error('Test feed ended unexpectedly');
          } finally {
            closed = true;
          }
        },
      },
    },
  });
  try {
    const device = await health.start('sensor');
    const demo = new AsyncFunction(
      'device',
      'metric',
      'request',
      'console',
      'saveBatch',
      code,
    );
    const execute = () =>
      demo(
        device,
        key,
        undefined,
        {
          log: (...args) => logs.push(args),
          warn: assert.fail,
          error: (error) => errors.push(error),
        },
        async (batch) => {
          saved.push(batch);
        },
      );
    if (fail) await assert.rejects(execute);
    else await execute();
    assert(closed, factory + ' left a reader open');
    count++;
    return { logs, saved, errors };
  } finally {
    await health.close();
  }
}
const numbers = (n) => Array.from({ length: n }, (_, i) => i);
const eeg = {
  clockId: 'lsl',
  timestamps: Float64Array.from(numbers(207)),
  channels: [{ key: 'lead', values: Float32Array.from(numbers(207)) }],
};
const first = await run(
  'lsl',
  'lslDevice',
  'eeg',
  'await recording.getBatch()',
  [eeg],
);
assert.equal(first.logs.length, 1);
assert.equal(first.logs[0][0].length, 100);
assert.equal(first.logs[0][1][0].values[99], 99);
const { logs } = await run('lsl', 'lslDevice', 'eeg', 'device.record(', [eeg]);
assert.deepEqual(
  logs.slice(0, -1).map(([ts]) => ts.length),
  [100, 100, 7],
);
assert.equal(logs.at(-1)[0].timestampsMs.at(-1), 206000);
assert.equal(logs.at(-1)[0].count, 10);

const steps = await run(
  'empatica',
  'empaticaE4Device',
  'accelerometer',
  "device.record('accelerometer'",
  [
    {
      header: { timestampStartSeconds: 5, sampleRateHz: 4 },
      firstSampleIndex: 2,
      values: Int32Array.from([1, 2, 3, 4, 5, 6]),
      channels: ['x', 'y', 'z'],
      unit: 'ADC-count',
    },
  ],
);
assert.deepEqual([...steps.logs[0][0]], [5500, 5750]);
assert.deepEqual(
  steps.logs[0][1].map((c) => [...c.values]),
  [
    [1, 4],
    [2, 5],
    [3, 6],
  ],
);
const irregular = await run(
  'empatica',
  'empaticaE4Device',
  'hrv',
  "device.record('hrv'",
  [
    {
      header: { timestampStartSeconds: 2 },
      detections: [
        { offsetSeconds: 0.25, intervalSeconds: 0.8 },
        { offsetSeconds: 1.5, intervalSeconds: 1.25 },
      ],
    },
  ],
);
assert.deepEqual([...irregular.logs[0][0]], [2250, 3500]);

const watch = await run(
  'wear-os',
  'wearDevice',
  'accelerometer',
  'device.record(',
  [
    {
      clockId: 'w',
      clock: 'android-elapsed-realtime-ns',
      timestamps: [10000000000000001n, 10000000001000001n],
      channels: [{ key: 'x', values: Float64Array.of(5, 8) }],
    },
  ],
);
assert.deepEqual([...watch.logs[0][0]], [0, 1]);

const muse = await run('muse', 'profileBleDevice', 'eeg', 'device.record(', [
  {
    packet: {
      samples: { TP9: Float64Array.of(5, 6) },
      nominalSampleRateHz: 256,
    },
  },
  {
    packet: {
      samples: { TP9: Float64Array.of(7) },
      nominalSampleRateHz: 256,
    },
  },
]);
assert.deepEqual([...muse.logs[0][0]], [0, 1000 / 256, 2000 / 256]);

const readings = numbers(12).map((index) => ({
  index,
  values: Int16Array.of(index),
}));
const saved = await run(
  'metawear',
  'metaWearDevice',
  'accelerometer',
  'saveBatch(',
  readings,
);
assert.deepEqual(
  saved.saved.map((group) => group.length),
  [4, 4, 2],
);
assert.deepEqual(
  saved.saved.flat().map((item) => item.raw.index),
  numbers(10),
);
const partial = await run(
  'metawear',
  'metaWearDevice',
  'accelerometer',
  'saveBatch(',
  readings.slice(0, 5),
  true,
);
assert.deepEqual(
  partial.saved.map((group) => group.length),
  [4, 1],
);
const events = await run(
  'neurosky',
  'neuroskyDevice',
  'events',
  'onStop(',
  readings,
);
assert.equal(events.logs.at(-1)[0], 'stopped');
const failed = await run(
  'neurosky',
  'neuroskyDevice',
  'events',
  'onStop(',
  [],
  true,
);
assert.equal(failed.errors.length, 1);
assert.equal(failed.logs.at(-1)[0], 'error');
console.log(count, 'driver examples ran with synthetic streams');
