import assert from 'node:assert/strict';
import test from 'node:test';
import { createHealthCodec, createSource } from '../src/core/index';
import { Biquad, SignalProcessor, createFilter, designBiquad, biquadResponse, designFIRLowpass, butterworth, filterPresets, SampleRing, signalStats, vectorMagnitude, readInt24, FixedFrameDecoder, sampleTime } from '../src/processing/index';
import type { FilterSpec, SignalBlock } from '../src/processing/index';
import reference from './fixtures/scipy-signals.json';
const source = createSource({ targetUserId: 'p1', connectionId: 'c1', deviceId: 'd1', transport: 'synthetic' });
const block = (values: number[] | Float64Array, changes: Partial<SignalBlock> = {}): SignalBlock => ({ source, streamId: 'eeg', sequence: 0, sampleRateHz: 250, startTimeMs: 0, clockId: 'device:boot1', channels: [{ key: 'x', unit: 'uV', values: Float64Array.from(values) }], ...changes });
const run = (spec: FilterSpec, input: ArrayLike<number>, fs = 250) => { const f = createFilter(spec, fs); return Float64Array.from(input, x => f.step(x)); };
const near = (a: number, b: number, eps = 1e-10) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);
const sine = (freq: number, fs = 250, n = 10000) => Float64Array.from({ length: n }, (_, i) => Math.sin(2 * Math.PI * freq * i / fs));

test('sample output matches independent SciPy 1.17 SOS and FIR reference fixtures', () => {
  for (const fixture of reference.cases) {
    const actual = run(fixture.spec as FilterSpec, reference.input, reference.sampleRateHz);
    actual.forEach((v, i) => near(v, fixture.expected[i], 1e-9));
  }
  const taps = reference.cases.find(c => c.spec.type === 'fir')!.spec.coefficients!;
  designFIRLowpass(25, 250, 63).forEach((v, i) => near(v, taps[i]));
});

test('plugin branches remain plain typed object trees; no unrelated adapter is loaded', () => {
  const heart = { connect: async () => 42 };
  const api = createHealthCodec({ local: { bluetooth: { heartRate: heart } }, cloud: {} });
  assert.equal(api.local.bluetooth.heartRate, heart); assert.equal(Object.isFrozen(api), true);
  assert.throws(() => createSource({ ...source, targetUserId: '' }), TypeError);
});
test('biquad response has correct low/high pass endpoints and -3dB corner', () => {
  for (const type of ['lowpass', 'highpass'] as const) {
    const c = designBiquad(type, 25, 250);
    near(biquadResponse(c, 25, 250).magnitude, Math.SQRT1_2);
    near(biquadResponse(c, type === 'lowpass' ? 0 : 125, 250).magnitude, 1);
    near(biquadResponse(c, type === 'lowpass' ? 125 : 0, 250).magnitude, 0);
  }
});
test('bandpass, notch, allpass, peak and shelves meet analytic response anchors', () => {
  near(biquadResponse(designBiquad('bandpass', 25, 250, 5), 25, 250).magnitude, 1);
  near(biquadResponse(designBiquad('notch', 50, 250, 30), 50, 250).magnitude, 0);
  for (const frequency of [0, 3, 25, 99, 125]) near(biquadResponse(designBiquad('allpass', 25, 250, 2), frequency, 250).magnitude, 1);
  near(biquadResponse(designBiquad('peak', 25, 250, 1, 6), 25, 250).magnitude, 10 ** (6 / 20));
  for (const gainDb of [-12, 0, 12]) for (const type of ['lowshelf', 'highshelf'] as const) {
    const c = designBiquad(type, 25, 250, Math.SQRT1_2, gainDb);
    near(biquadResponse(c, type === 'lowshelf' ? 0 : 125, 250).magnitude, 10 ** (gainDb / 20));
    near(biquadResponse(c, type === 'lowshelf' ? 125 : 0, 250).magnitude, 1);
  }
});
test('actual notch output suppresses mains while retaining a 10 Hz signal', () => {
  const notch = { type: 'notch', frequencyHz: 50, q: 30 } as const;
  assert.ok(signalStats(run(notch, sine(50)).subarray(3000)).rms < 1e-8);
  assert.ok(signalStats(run(notch, sine(10)).subarray(3000)).rms > 0.70);
});
test('Butterworth orders have true -3dB cutoff and improved stop-band rejection', () => {
  for (const order of [2, 4, 6, 8, 10, 12]) {
    const input = sine(25); const f = butterworth('lowpass', 25, 250, order);
    const output = Float64Array.from(input, x => f.step(x));
    near(signalStats(output.subarray(5000)).rms, 0.5, 1e-8);
  }
  const low = run({ type: 'butterworth-lowpass', frequencyHz: 25, order: 8 }, sine(80));
  assert.ok(signalStats(low.subarray(5000)).rms < 0.0001);
});
test('mains harmonics strictly below Nyquist are applied; low-rate invalid fundamental is rejected', () => {
  const spec = { type: 'mains', frequencyHz: 50, harmonics: 6, q: 30 } as const;
  assert.ok(signalStats(run(spec, sine(100)).subarray(5000)).rms < 1e-8);
  assert.throws(() => createFilter(spec, 100), /Nyquist/);
});
test('DC blocker removes constant bias and reset starts from zero state', () => {
  const f = createFilter({ type: 'dc-block', frequencyHz: 0.5 }, 250);
  const first = f.step(100); let y = first; for (let i = 0; i < 10000; i++) y = f.step(100);
  assert.ok(Math.abs(y) < 1e-40); f.reset(); near(f.step(100), first);
});
test('moving average includes current sample; startup count and wrap are correct', () => {
  assert.deepEqual([...run({ type: 'moving-average', samples: 3 }, [1, 2, 3, 4, 5])], [1, 1.5, 2, 3, 4]);
  near(run({ type: 'moving-rms', samples: 2 }, [-3, 4])[1], Math.sqrt(12.5));
  assert.deepEqual([...run({ type: 'median', samples: 3 }, [1, 1, 1000, 1, 1])], [1, 1, 1, 1, 1]);
});
test('EMA time constant, rectification, calibration with zero scale, and FIR taps', () => {
  const ema = createFilter({ type: 'ema', timeConstantMs: 1000 }, 100); near(ema.step(0), 0);
  let y = 0; for (let i = 0; i < 100; i++) y = ema.step(1); near(y, 1 - Math.exp(-1));
  assert.deepEqual([...run({ type: 'rectify' }, [-1, 0, 2])], [1, 0, 2]);
  assert.deepEqual([...run({ type: 'affine', scale: 0, offset: 2, outputUnit: 'mV' }, [3, 4])], [2, 2]);
  assert.deepEqual([...run({ type: 'fir', coefficients: [0.25, 0.5, 0.25] }, [1, 0, 0, 0])], [0.25, 0.5, 0.25, 0]);
  const taps = designFIRLowpass(25, 250); near(taps.reduce((a, b) => a + b), 1);
  for (let i = 0; i < taps.length; i++) near(taps[i], taps[taps.length - 1 - i]);
  assert.ok(signalStats(run({ type: 'fir', coefficients: taps }, sine(80)).subarray(5000)).rms < 0.001);
});
test('reject invalid designs, windows, rates and nonfinite parameters', () => {
  for (const spec of [
    { type: 'lowpass', frequencyHz: 125 }, { type: 'notch', frequencyHz: -1 }, { type: 'notch', frequencyHz: 60, q: 0 },
    { type: 'butterworth-lowpass', frequencyHz: 20, order: 3 }, { type: 'bandpass-range', lowHz: 40, highHz: 20 },
    { type: 'moving-average', samples: 0 }, { type: 'median', samples: 102 }, { type: 'ema', timeConstantMs: NaN },
    { type: 'affine', scale: Infinity, outputUnit: 'V' }, { type: 'fir', coefficients: [] }, { type: 'nonsense', frequencyHz: 20 }
  ] as FilterSpec[]) assert.throws(() => createFilter(spec, 250));
  assert.throws(() => designFIRLowpass(20, 250, 10)); assert.throws(() => designBiquad('lowpass', 20, 0));
  assert.throws(() => createFilter({ type: 'fir', coefficients: new Array(3) }, 250));
  const coefficients = { ...designBiquad('lowpass', 20, 250) }, f = new Biquad(coefficients); coefficients.b0 = NaN; assert.ok(Number.isFinite(f.step(1)));
  assert.throws(() => new Biquad({ b0: 1, b1: 0, b2: 0, a1: 0, a2: 2 }), /unstable/);
});
test('chunked streams are sample-identical to continuous processing; no raw buffers are retained', () => {
  const options = { channels: { x: [{ type: 'bandpass-range', lowHz: 1, highHz: 40, order: 4 }, { type: 'mains', frequencyHz: 50 }] as FilterSpec[] } };
  const values = sine(10, 250, 1024);
  const expected = new SignalProcessor(options).process(block(values)).channels[0].values;
  const processor = new SignalProcessor(options), actual: number[] = [];
  let start = 0, sequence = 0;
  for (const n of [1, 3, 64, 7, 128, 821]) {
    const result = processor.process(block(values.slice(start, start + n), { sequence, startTimeMs: start * 4 }));
    actual.push(...result.channels[0].values); assert.equal(result.processing.resetReason, sequence ? undefined : 'initial'); start += n; sequence++;
  }
  assert.deepEqual(actual, [...expected]);
});
test('sources and streams have isolated state; snapshots ignore later caller mutation', () => {
  const specs: FilterSpec[] = [{ type: 'moving-average', samples: 3 }];
  const processor = new SignalProcessor({ channels: { x: specs } }); specs[0] = { type: 'rectify' };
  processor.process(block([1, 2]));
  const other = processor.process(block([9], { source: { ...source, targetUserId: 'p2' } })); near(other.channels[0].values[0], 9);
  const next = processor.process(block([3], { sequence: 1, startTimeMs: 8 })); near(next.channels[0].values[0], 2);
  processor.release(source, 'eeg'); assert.equal(processor.streamCount, 1); processor.reset(); assert.equal(processor.streamCount, 0);
});
test('sequence, time gaps and format changes reset state with an explicit reason', () => {
  const p = new SignalProcessor({ channels: { x: [{ type: 'moving-average', samples: 3 }] } });
  p.process(block([10]));
  for (const [sequence, startTimeMs, reason, changes] of [[2, 8, 'sequence-gap', {}], [3, 100, 'clock-gap', {}], [4, 104, 'format-change', { clockId: 'device:boot2' }]] as const) {
    const r = p.process(block([1], { sequence, startTimeMs, ...changes })); assert.equal(r.processing.resetReason, reason); near(r.channels[0].values[0], 1);
  }
  assert.throws(() => p.process(block([10], { sequence: 4 })), /Sequence/);
});
test('copy default preserves raw data; explicit in-place ownership and calibration units', () => {
  const p = new SignalProcessor({ channels: { x: [{ type: 'affine', scale: 0.001, outputUnit: 'mV' }] } });
  const input = block([1000]); const r = p.process(input); near(input.channels[0].values[0], 1000); near(r.channels[0].values[0], 1); assert.equal(r.channels[0].unit, 'mV');
  const next = block([2000], { sequence: 1, startTimeMs: 4 }); const s = p.process(next, { inPlace: true }); assert.equal(s.channels[0].values, next.channels[0].values); near(next.channels[0].values[0], 2);
});
test('NaN/Infinity and arithmetic overflow are flagged without poisoning subsequent samples', () => {
  const p = new SignalProcessor({ channels: { x: [{ type: 'moving-average', samples: 3 }] } });
  const r = p.process(block([2, NaN, 4, Infinity, 6])); assert.equal(r.processing.invalidSamples, 2); near(r.channels[0].values[2], 4); near(r.channels[0].values[4], 6);
  const q = new SignalProcessor({ channels: { x: [{ type: 'affine', scale: 1e20, outputUnit: 'V' }] } });
  const s = q.process(block([], { channels: [{ key: 'x', unit: 'V', values: new Float32Array([1e20, 1]) }] })); assert.equal(s.processing.overflowSamples, 1); assert.ok(Number.isNaN(s.channels[0].values[0])); assert.ok(Number.isFinite(s.channels[0].values[1]));
});
test('block and state budgets, malformed channels, and overlapping views are rejected', () => {
  const p = new SignalProcessor({ channels: {}, maxStreams: 1, maxSamplesPerBlock: 4 }); p.process(block([1]));
  assert.throws(() => p.process(block([1], { streamId: 'other' })), /limit/);
  assert.throws(() => p.process(block([1, 2, 3, 4, 5])), /sample/);
  assert.throws(() => new SignalProcessor({ channels: {} }).process(block([1], { sampleRateHz: 0 })));
  assert.throws(() => new SignalProcessor({ channels: {} }).process(block([], {})));
  assert.throws(() => new SignalProcessor({ channels: { x: [{ type: 'moving-average', samples: 5 }] }, maxStateSamples: 4 }).process(block([1])), /memory budget/);
  const values = new Float64Array(4);
  assert.throws(() => new SignalProcessor({ channels: {} }).process(block([], { channels: [{ key: 'a', unit: 'V', values }, { key: 'b', unit: 'V', values }] })), /Overlapping/);
});
test('validation accepts adjacent views in channel order and rejects overlap across sample widths', () => {
  const storage = new ArrayBuffer(48);
  const channels = [
    { key: 'b', unit: 'V', values: new Float64Array(storage, 16, 2) },
    { key: 'a', unit: 'V', values: new Float32Array(storage, 8, 2) },
    { key: 'c', unit: 'V', values: new Float32Array(storage, 32, 2) },
  ];
  const processor = new SignalProcessor({ channels: {} });
  assert.deepEqual(processor.process(block([], { channels })).channels.map(channel => channel.key), ['b', 'a', 'c']);
  const overlap = { ...channels[2], values: new Float32Array(storage, 12, 2) };
  assert.throws(() => processor.process(block([], { channels: [overlap, ...channels.slice(0, 2)] })), /Overlapping/);
});
test('presets are explicit ordinary objects; accelerometer preserves gravity/DC, EEG rejects low rates', () => {
  const p = new SignalProcessor({ channels: { x: filterPresets.accelerometer() } });
  near(p.process(block(Array(3000).fill(9.81))).channels[0].values[2999], 9.81, 1e-8);
  assert.throws(() => new SignalProcessor({ channels: { x: filterPresets.eeg() } }).process(block([0], { sampleRateHz: 50 })), /Nyquist/);
});
test('ring wraparound/overflow, statistics, axes and byte slices are correct', () => {
  const ring = new SampleRing(4); ring.push([1, 2, 3]); const a = new Float64Array(2); assert.equal(ring.readInto(a), 2); assert.deepEqual([...a], [1, 2]);
  ring.push([4, 5, 6]); assert.throws(() => ring.push([7]), /full/); const b = new Float64Array(4); ring.readInto(b); assert.deepEqual([...b], [3, 4, 5, 6]);
  const stats = signalStats([1, 2, 3, NaN]); near(stats.mean, 2); near(stats.variance, 2 / 3); assert.equal(stats.invalid, 1);
  assert.deepEqual([...vectorMagnitude([3], [4], [12])], [13]);
  const bytes = new Uint8Array([99, 0x80, 0, 0, 99]); near(readInt24(new DataView(bytes.buffer, 1, 3), 0), -8388608);
  near(readInt24(new DataView(Uint8Array.from([255, 255, 127]).buffer), 0, true), 8388607);
  const frames: number[][] = [], decoder = new FixedFrameDecoder(3); decoder.push(new Uint8Array([1, 2]), f => frames.push([...f])); decoder.push(new Uint8Array([3, 4, 5, 6, 7]), f => frames.push([...f])); assert.deepEqual(frames, [[1, 2, 3], [4, 5, 6]]);
  near(sampleTime(1000, 250, 250), 2000);
});
