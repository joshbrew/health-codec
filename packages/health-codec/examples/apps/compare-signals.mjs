import { createSampleBuffer, readHealthWindow } from 'health-codec/api';

const ppg = createSampleBuffer({ capacity: 500 });
const motion = createSampleBuffer({ capacity: 250 });

// A real device adapter would pass each packet to one of these buffers.
// These demo readings already share a time origin.
ppg.push({
  clockId: 'watch',
  startTimeMs: 0,
  sampleRateHz: 100,
  channels: [{ key: 'red', values: [8, 12, 15, 11] }],
});

motion.push({
  clockId: 'watch',
  timestampsMs: [5, 27],
  channels: [{ key: 'x', values: [0.2, 0.5] }],
});

const window = readHealthWindow(
  { ppg, motion },
  { clockId: 'watch', fromMs: 0, toMs: 30 },
);

for (const [name, batch] of Object.entries(window)) {
  console.log(name, batch.count, 'samples at', batch.timestampsMs, 'ms');
}
