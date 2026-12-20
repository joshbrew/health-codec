import { performance } from 'node:perf_hooks';
import { SignalProcessor, filterPresets } from '../dist/processing/index.js';
import { createNodeSignalProcessor } from '../dist/node/index.js';
import { decodeHeartRateMeasurement } from '../dist/local/heart-rate.js';
const source = { targetUserId: 'bench', connectionId: 'bench', deviceId: 'synthetic', transport: 'memory' };
const workloads = [
  { name: '8-channel EEG', channels: 8, fs: 250, spec: filterPresets.eeg({ mainsHz: 50 }) },
  { name: '2-channel PPG', channels: 2, fs: 100, spec: filterPresets.ppg() },
  { name: '3-axis accelerometer', channels: 3, fs: 100, spec: filterPresets.accelerometer() },
  { name: '8-channel EMG + RMS envelope', channels: 8, fs: 2000, spec: [...filterPresets.emg({ mainsHz: 60 }), ...filterPresets.emgEnvelope()] }
];
let checksum = 0;
for (const w of workloads) {
  const config = { channels: Object.fromEntries(Array.from({ length: w.channels }, (_, i) => [`ch${i}`, w.spec])) };
  const blocks = Array.from({ length: 256 }, (_, sequence) => ({ source, streamId: 'signal', sequence, sampleRateHz: w.fs, startTimeMs: sequence * 128000 / w.fs, clockId: 'synthetic', channels: Array.from({ length: w.channels }, (_, ch) => ({ key: `ch${ch}`, unit: 'test-unit', values: Float64Array.from({ length: 128 }, (_, i) => Math.sin((sequence * 128 + i) * 0.15 + ch)) })) }));
  const times = [];
  for (let pass = 0; pass < 6; pass++) {
    const processor = new SignalProcessor(config), start = performance.now();
    for (const b of blocks) checksum += processor.process(b).channels[0].values[127];
    if (pass) times.push(performance.now() - start);
  }
  times.sort((a, b) => a - b);
  const durationSeconds = blocks.length * 128 / w.fs;
  console.log(`${w.name}: ${(times[2] / durationSeconds).toFixed(3)} ms processing / second of synthetic recording; ${(times[2] / blocks.length).toFixed(3)} ms / 128-sample block, median of 5 runs (copy enabled).`);
  const worker = createNodeSignalProcessor(config);
  try {
    await worker.ready; const start = performance.now();
    for (const b of blocks) checksum += (await worker.process(b)).channels[0].values[127];
    console.log(`  Node worker: ${((performance.now() - start) / blocks.length).toFixed(3)} ms / block sequential round trip, cloning input; excludes startup.`);
  } finally { worker.close(); }
}
const packet = new DataView(new Uint8Array([22, 72, 0, 4, 0xe8, 3, 0x1a, 4]).buffer);
for (let i = 0; i < 10000; i++) checksum += decodeHeartRateMeasurement(packet, 1).hr;
const times = [];
for (let pass = 0; pass < 5; pass++) {
  const start = performance.now(); for (let i = 0; i < 100000; i++) checksum += decodeHeartRateMeasurement(packet, 1).hr;
  times.push(performance.now() - start);
}
times.sort((a, b) => a - b);
console.log(`Heart rate + 3 RR intervals: ${(times[2] * 1000 / 100000).toFixed(3)} µs / decoded packet (synthetic parser only).`);
console.log(`Checksum ${checksum.toFixed(3)}. Local CPU microbenchmarks, not hardware throughput, battery life, network or end-to-end latency guarantees.`);
