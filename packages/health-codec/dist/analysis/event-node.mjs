// src/analysis/event-node.mjs
import { parentPort } from "node:worker_threads";

// src/processing/validation.ts
function finite(value2, name) {
  if (!Number.isFinite(value2)) throw new RangeError(`${name} must be finite`);
  return value2;
}
function positive(value2, name) {
  if (finite(value2, name) <= 0) throw new RangeError(`${name} must be positive`);
  return value2;
}
function integer(value2, low, high, name) {
  if (!Number.isSafeInteger(value2) || value2 < low || value2 > high) throw new RangeError(`${name} must be an integer in ${low}..${high}`);
  return value2;
}
function signalText(value2, name) {
  if (typeof value2 !== "string" || !value2.trim() || value2.length > 1024) throw new TypeError(`Invalid ${name}`);
}

// src/analysis/simulator.ts
function simulateEvents(input = {}) {
  const options = {
    id: input.id ?? "simulation",
    seed: input.seed ?? 42,
    durationSeconds: input.durationSeconds ?? 48,
    fastRateHz: input.fastRateHz ?? 256,
    slowRateHz: input.slowRateHz ?? 96,
    eventDurationSeconds: input.eventDurationSeconds ?? 1,
    periodSeconds: input.periodSeconds ?? 6,
    eventAmplitude: input.eventAmplitude ?? 1.4,
    noiseAmplitude: input.noiseAmplitude ?? 0.12,
    waveform: input.waveform ?? "burst",
    testDurationScale: input.testDurationScale ?? 1.2
  };
  signalText(options.id, "simulation id");
  integer(options.seed, 0, 4294967295, "seed");
  for (const [name, value2] of Object.entries(options)) if (typeof value2 === "number" && !Number.isFinite(value2)) throw new RangeError("Invalid simulation " + name);
  if (options.durationSeconds < 12 || options.durationSeconds > 300 || options.fastRateHz < 64 || options.fastRateHz > 2e3 || options.slowRateHz < 64 || options.slowRateHz > 1e3 || options.eventDurationSeconds < 0.25 || options.eventDurationSeconds > 4 || options.periodSeconds < options.eventDurationSeconds * 2 || options.periodSeconds > options.durationSeconds / 2 || options.eventAmplitude < 0 || options.eventAmplitude > 10 || options.noiseAmplitude < 0 || options.noiseAmplitude > 2 || options.testDurationScale < 0.5 || options.testDurationScale > 2 || !["burst", "biphasic", "chirp"].includes(options.waveform)) throw new RangeError("Simulation settings outside supported range");
  const truth = [], recordings = [];
  for (let session2 = 0; session2 < 2; session2++) {
    const id = options.id + (session2 ? ":B" : ":A"), clockId = "simulation:" + id, starts = [];
    const first = session2 ? 4.15 : 3, period = options.periodSeconds * (session2 ? 1.13 : 1), eventDuration = options.eventDurationSeconds * (session2 ? options.testDurationScale : 1);
    for (let start = first; start + eventDuration < options.durationSeconds - 1; start += period) {
      starts.push(start);
      truth.push({ recordingId: id, clockId, startTimeMs: start * 1e3, endTimeMs: (start + eventDuration) * 1e3, label: "event" });
    }
    const streams = [options.fastRateHz * (session2 ? 0.75 : 1), options.slowRateHz * (session2 ? 5 / 6 : 1)].map((sampleRateHz, channel) => {
      positive(sampleRateHz, "simulation sample rate");
      const count = Math.floor(options.durationSeconds * sampleRateHz), values = new Float64Array(count), background = new Float64Array(count);
      let seed = options.seed + session2 * 983 + channel * 7919 >>> 0;
      const random = () => {
        seed = Math.imul(seed, 1664525) + 1013904223 >>> 0;
        return seed / 4294967296;
      };
      for (let i = 0; i < count; i++) {
        const t = i / sampleRateHz, phase = session2 * 0.73 + channel * 0.3;
        let value2 = 0.25 * Math.sin(2 * Math.PI * 1.1 * t + phase) + 0.1 * Math.sin(2 * Math.PI * 0.17 * t) + options.noiseAmplitude * (random() + random() + random() - 1.5);
        background[i] = value2;
        for (const start of starts) {
          const u = (t - start - channel * 0.025) / eventDuration;
          if (u < 0 || u >= 1) continue;
          const taper = Math.sin(Math.PI * u) ** 2;
          const event = options.waveform === "burst" ? taper * Math.sin(2 * Math.PI * 8 * u) : options.waveform === "chirp" ? taper * Math.sin(2 * Math.PI * (3 * u + 5 * u * u)) : Math.exp(-(((u - 0.35) / 0.09) ** 2)) - 0.7 * Math.exp(-(((u - 0.62) / 0.12) ** 2));
          value2 += options.eventAmplitude * (session2 ? 0.9 : 1) * (channel ? 0.75 : 1) * event;
        }
        values[i] = value2;
      }
      return {
        source: { targetUserId: "synthetic", connectionId: id + ":" + channel, deviceId: channel ? "slow-sensor" : "fast-sensor", transport: "simulation" },
        streamId: channel ? "slow" : "fast",
        sequence: 0,
        sampleRateHz,
        startTimeMs: 0,
        clockId,
        channels: [{ key: "value", unit: "a.u.", values }, { key: "background", unit: "a.u.", values: background }]
      };
    });
    recordings.push({ id, clockId, streams, channels: { fast: { streamId: "fast", key: "value" }, slow: { streamId: "slow", key: "value" }, background: { streamId: "fast", key: "background" } } });
  }
  const example = truth.find((t) => t.recordingId === recordings[0].id);
  return { id: options.id, options, recordings, truth, starter: { id: options.id + ":starter", recordingId: example.recordingId, clockId: example.clockId, startTimeMs: example.startTimeMs, endTimeMs: example.endTimeMs, label: "event", channelKeys: ["fast", "slow"], origin: "starter" } };
}
function evaluateEvents(predictions, truth, minimumIou = 0.4) {
  if (!Number.isFinite(minimumIou) || minimumIou <= 0 || minimumIou > 1) throw new RangeError("Invalid interval overlap threshold");
  const used = /* @__PURE__ */ new Set();
  let truePositives = 0;
  for (const prediction of [...predictions].sort((a, b) => b.score - a.score)) {
    let best = -1, overlap2 = minimumIou;
    for (let i = 0; i < truth.length; i++) {
      const target = truth[i];
      if (used.has(i) || target.recordingId !== prediction.recordingId || target.clockId !== prediction.clockId || prediction.label !== target.label) continue;
      const intersection = Math.max(0, Math.min(target.endTimeMs, prediction.endTimeMs) - Math.max(target.startTimeMs, prediction.startTimeMs)), union = Math.max(target.endTimeMs, prediction.endTimeMs) - Math.min(target.startTimeMs, prediction.startTimeMs), iou = intersection / union;
      if (iou >= overlap2) {
        overlap2 = iou;
        best = i;
      }
    }
    if (best >= 0) {
      truePositives++;
      used.add(best);
    }
  }
  return { truePositives, falsePositives: predictions.length - truePositives, falseNegatives: truth.length - truePositives, precision: predictions.length ? truePositives / predictions.length : 0, recall: truth.length ? truePositives / truth.length : 0 };
}

// src/processing/filters.ts
function frequency(value2, sampleRateHz) {
  positive(sampleRateHz, "sampleRateHz");
  if (positive(value2, "frequencyHz") >= sampleRateHz / 2) throw new RangeError("frequencyHz must be below Nyquist");
  return value2;
}
function checkedCoefficients(c) {
  const result = { b0: c.b0, b1: c.b1, b2: c.b2, a1: c.a1, a2: c.a2 };
  if (!Object.values(result).every(Number.isFinite) || !(Math.abs(result.a2) < 1 && 1 + result.a1 + result.a2 > 0 && 1 - result.a1 + result.a2 > 0)) throw new RangeError("Numerically unstable biquad parameters");
  return Object.freeze(result);
}
function designBiquad(type, frequencyHz, sampleRateHz, q = Math.SQRT1_2, gainDb = 0) {
  frequency(frequencyHz, sampleRateHz);
  positive(q, "q");
  finite(gainDb, "gainDb");
  if (Math.abs(gainDb) > 120) throw new RangeError("gainDb must be in -120..120");
  const w = 2 * Math.PI * frequencyHz / sampleRateHz, c = Math.cos(w), s = Math.sin(w);
  const alpha = s / (2 * q), A = 10 ** (gainDb / 40), beta = 2 * Math.sqrt(A) * alpha;
  let b0, b1, b2, a0 = 1 + alpha, a1 = -2 * c, a2 = 1 - alpha;
  switch (type) {
    case "lowpass":
      b0 = b2 = (1 - c) / 2;
      b1 = 1 - c;
      break;
    case "highpass":
      b0 = b2 = (1 + c) / 2;
      b1 = -(1 + c);
      break;
    case "bandpass":
      b0 = alpha;
      b1 = 0;
      b2 = -alpha;
      break;
    // constant 0 dB peak
    case "notch":
      b0 = b2 = 1;
      b1 = -2 * c;
      break;
    case "allpass":
      b0 = 1 - alpha;
      b1 = -2 * c;
      b2 = 1 + alpha;
      break;
    case "peak":
      b0 = 1 + alpha * A;
      b1 = -2 * c;
      b2 = 1 - alpha * A;
      a0 = 1 + alpha / A;
      a2 = 1 - alpha / A;
      break;
    case "lowshelf":
      b0 = A * (A + 1 - (A - 1) * c + beta);
      b1 = 2 * A * (A - 1 - (A + 1) * c);
      b2 = A * (A + 1 - (A - 1) * c - beta);
      a0 = A + 1 + (A - 1) * c + beta;
      a1 = -2 * (A - 1 + (A + 1) * c);
      a2 = A + 1 + (A - 1) * c - beta;
      break;
    case "highshelf":
      b0 = A * (A + 1 + (A - 1) * c + beta);
      b1 = -2 * A * (A - 1 + (A + 1) * c);
      b2 = A * (A + 1 + (A - 1) * c - beta);
      a0 = A + 1 - (A - 1) * c + beta;
      a1 = 2 * (A - 1 - (A + 1) * c);
      a2 = A + 1 - (A - 1) * c - beta;
      break;
    default:
      throw new TypeError(`Unknown biquad: ${type}`);
  }
  const result = { b0: b0 / a0, b1: b1 / a0, b2: b2 / a0, a1: a1 / a0, a2: a2 / a0 };
  return checkedCoefficients(result);
}
var Biquad = class {
  z1 = 0;
  z2 = 0;
  coefficients;
  constructor(coefficients) {
    this.coefficients = checkedCoefficients(coefficients);
  }
  step(x) {
    const c = this.coefficients, y = c.b0 * x + this.z1;
    this.z1 = c.b1 * x - c.a1 * y + this.z2;
    this.z2 = c.b2 * x - c.a2 * y;
    return y;
  }
  reset() {
    this.z1 = this.z2 = 0;
  }
};
var Cascade = class {
  constructor(filters) {
    this.filters = filters;
  }
  filters;
  step(x) {
    for (const f of this.filters) x = f.step(x);
    return x;
  }
  reset() {
    for (const f of this.filters) f.reset();
  }
};
function butterworth(type, cutoffHz, sampleRateHz, order = 4) {
  integer(order, 2, 12, "order");
  if (order % 2) throw new RangeError("Butterworth order must be even");
  const sections = [];
  for (let k = 0; k < order / 2; k++) sections.push(new Biquad(designBiquad(type, cutoffHz, sampleRateHz, 1 / (2 * Math.cos((2 * k + 1) * Math.PI / (2 * order))))));
  return new Cascade(sections);
}
var WindowFilter = class {
  constructor(type, size) {
    this.type = type;
    integer(size, 1, type === "median" ? 101 : 65536, "samples");
    this.buffer = new Float64Array(size);
    this.scratch = type === "median" ? new Float64Array(size) : new Float64Array(0);
  }
  type;
  buffer;
  index = 0;
  count = 0;
  sum = 0;
  scratch;
  step(x) {
    const v = this.type === "moving-rms" ? x * x : x;
    if (this.type !== "median") this.sum += v - this.buffer[this.index];
    this.buffer[this.index] = v;
    this.index = (this.index + 1) % this.buffer.length;
    this.count = Math.min(this.count + 1, this.buffer.length);
    if (this.type === "median") {
      for (let i = 0; i < this.count; i++) {
        const n = this.buffer[i];
        let j = i;
        while (j > 0 && this.scratch[j - 1] > n) {
          this.scratch[j] = this.scratch[j - 1];
          j--;
        }
        this.scratch[j] = n;
      }
      const mid = this.count >> 1;
      return this.count % 2 ? this.scratch[mid] : (this.scratch[mid - 1] + this.scratch[mid]) / 2;
    }
    return this.type === "moving-rms" ? Math.sqrt(Math.max(0, this.sum / this.count)) : this.sum / this.count;
  }
  reset() {
    this.buffer.fill(0);
    this.index = this.count = this.sum = 0;
  }
};
var FIR = class {
  coefficients;
  buffer;
  index = 0;
  constructor(coefficients) {
    integer(coefficients.length, 1, 4096, "FIR taps");
    for (let i = 0; i < coefficients.length; i++) finite(coefficients[i], "coefficient");
    this.coefficients = Float64Array.from(coefficients);
    this.buffer = new Float64Array(coefficients.length);
  }
  step(x) {
    this.buffer[this.index] = x;
    let y = 0, j = this.index;
    for (let k = 0; k < this.coefficients.length; k++) {
      y += this.coefficients[k] * this.buffer[j];
      if (--j < 0) j = this.buffer.length - 1;
    }
    this.index = (this.index + 1) % this.buffer.length;
    return y;
  }
  reset() {
    this.buffer.fill(0);
    this.index = 0;
  }
};
function createFilter(spec, sampleRateHz) {
  positive(sampleRateHz, "sampleRateHz");
  switch (spec.type) {
    case "butterworth-lowpass":
    case "butterworth-highpass":
      return butterworth(spec.type === "butterworth-lowpass" ? "lowpass" : "highpass", spec.frequencyHz, sampleRateHz, spec.order);
    case "bandpass-range":
      if (!(spec.lowHz < spec.highHz)) throw new RangeError("lowHz must be below highHz");
      return new Cascade([butterworth("highpass", spec.lowHz, sampleRateHz, spec.order), butterworth("lowpass", spec.highHz, sampleRateHz, spec.order)]);
    case "mains": {
      if (spec.frequencyHz !== 50 && spec.frequencyHz !== 60) throw new RangeError("Mains frequency must be 50 or 60 Hz");
      const count = integer(spec.harmonics ?? 1, 1, 16, "harmonics"), filters = [];
      frequency(spec.frequencyHz, sampleRateHz);
      for (let i = 1; i <= count && spec.frequencyHz * i < sampleRateHz / 2; i++) filters.push(new Biquad(designBiquad("notch", spec.frequencyHz * i, sampleRateHz, spec.q ?? 30)));
      return new Cascade(filters);
    }
    case "dc-block": {
      frequency(spec.frequencyHz, sampleRateHz);
      const r = Math.exp(-2 * Math.PI * spec.frequencyHz / sampleRateHz), gain = (1 + r) / 2;
      let previous = 0, output = 0;
      return { step(x) {
        const y = gain * (x - previous) + r * output;
        previous = x;
        output = y;
        return y;
      }, reset() {
        previous = output = 0;
      } };
    }
    case "moving-average":
    case "moving-rms":
    case "median":
      return new WindowFilter(spec.type, spec.samples);
    case "ema": {
      positive(spec.timeConstantMs, "timeConstantMs");
      const alpha = -Math.expm1(-1e3 / (sampleRateHz * spec.timeConstantMs));
      let y = 0, started = false;
      return { step(x) {
        y = started ? y + alpha * (x - y) : x;
        started = true;
        return y;
      }, reset() {
        y = 0;
        started = false;
      } };
    }
    case "rectify":
      return { step: Math.abs, reset() {
      } };
    case "affine": {
      const scale = finite(spec.scale, "scale"), offset = finite(spec.offset ?? 0, "offset");
      if (!spec.outputUnit?.trim()) throw new TypeError("Affine conversion requires outputUnit");
      return { step: (x) => x * scale + offset, reset() {
      } };
    }
    case "fir":
      return new FIR(spec.coefficients);
    default:
      return new Biquad(designBiquad(spec.type, spec.frequencyHz, sampleRateHz, spec.q, spec.gainDb));
  }
}

// src/processing/tools.ts
function signalStats(values) {
  let count = 0, invalid = 0, mean = 0, m2 = 0, min = Infinity, max = -Infinity, squareMean = 0;
  for (let i = 0; i < values.length; i++) {
    const x = values[i];
    if (!Number.isFinite(x)) {
      invalid++;
      continue;
    }
    count++;
    const d = x - mean;
    mean += d / count;
    m2 += d * (x - mean);
    squareMean += (x * x - squareMean) / count;
    min = Math.min(min, x);
    max = Math.max(max, x);
  }
  return { count, invalid, mean: count ? mean : NaN, variance: count ? m2 / count : NaN, rms: count ? Math.sqrt(squareMean) : NaN, min: count ? min : NaN, max: count ? max : NaN };
}

// src/processing/resampling.ts
function resampleUniform(input, options) {
  const from = positive(options.sourceRateHz, "sourceRateHz"), to = positive(options.targetRateHz, "targetRateHz");
  integer(input.length, 1, 16777216, "sample count");
  const start = finite(options.startSample ?? 0, "startSample"), ratio = from / to;
  const count = options.count ?? Math.max(0, Math.ceil((input.length - start) / ratio));
  integer(count, 0, 1048576, "output sample count");
  const half = integer(options.halfWidth ?? 24, 4, 128, "halfWidth");
  const edge = options.edge ?? "missing";
  if (!["missing", "extend"].includes(edge)) throw new TypeError("Invalid resampling edge policy");
  const cutoff = positive(options.cutoffHz ?? 0.45 * Math.min(from, to), "cutoffHz");
  if (cutoff >= Math.min(from, to) / 2) throw new RangeError("Resampling cutoff must be below both Nyquist frequencies");
  const output = new Float64Array(count);
  if (from === to && Number.isInteger(start) && options.cutoffHz === void 0) {
    for (let i = 0; i < count; i++) {
      const p = start + i;
      output[i] = p >= 0 && p < input.length ? input[p] : edge === "extend" ? input[Math.max(0, Math.min(input.length - 1, p))] : NaN;
    }
    return output;
  }
  const radius = Math.ceil(half * Math.max(1, ratio));
  if (radius > 8192 || count * (2 * radius + 1) > 2e8) throw new RangeError("Resampling work budget exceeded; use staged decimation or smaller chunks");
  const fc = cutoff / from, phases = /* @__PURE__ */ new Map(), maxPhases = Math.max(1, Math.floor(65536 / (2 * radius + 1)));
  for (let i = 0; i < count; i++) {
    const position = start + i * ratio, center = Math.floor(position), fraction = position - center;
    const phase = Math.round(fraction * 1e10) / 1e10;
    let weights = phases.get(phase);
    if (!weights) {
      weights = new Float64Array(2 * radius + 1);
      let sum = 0;
      for (let k = -radius; k <= radius; k++) {
        const d = k - phase, z = 2 * fc * d;
        const taper = Math.abs(d) > radius ? 0 : 0.42 + 0.5 * Math.cos(Math.PI * d / radius) + 0.08 * Math.cos(2 * Math.PI * d / radius);
        const w = 2 * fc * (Math.abs(z) < 1e-12 ? 1 : Math.sin(Math.PI * z) / (Math.PI * z)) * taper;
        weights[k + radius] = w;
        sum += w;
      }
      for (let k = 0; k < weights.length; k++) weights[k] /= sum;
      if (phases.size >= maxPhases) phases.delete(phases.keys().next().value);
      phases.set(phase, weights);
    }
    let value2 = 0, valid = true;
    for (let k = -radius; k <= radius; k++) {
      const w = weights[k + radius];
      if (Math.abs(w) < 1e-14) continue;
      let p = center + k;
      if (p < 0 || p >= input.length) {
        if (edge === "missing") {
          valid = false;
          break;
        }
        p = Math.max(0, Math.min(input.length - 1, p));
      }
      const x = input[p];
      if (!Number.isFinite(x)) {
        valid = false;
        break;
      }
      value2 += w * x;
    }
    output[i] = valid ? value2 : NaN;
  }
  return output;
}

// src/core/source.ts
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/processing/block.ts
function validateBlock(block, maxSamples = 1048576) {
  createSource(block.source);
  signalText(block.streamId, "streamId");
  signalText(block.clockId, "clockId");
  integer(block.sequence, 0, Number.MAX_SAFE_INTEGER, "sequence");
  positive(block.sampleRateHz, "sampleRateHz");
  finite(block.startTimeMs, "startTimeMs");
  integer(block.channels.length, 1, 256, "channel count");
  const count = block.channels[0].values.length;
  integer(count, 1, maxSamples, "sample count");
  if (count * block.channels.length > maxSamples) throw new RangeError("Block sample budget exceeded");
  const keys = /* @__PURE__ */ new Set();
  const viewsByBuffer = /* @__PURE__ */ new Map();
  for (const { key, unit, values } of block.channels) {
    signalText(key, "channel key");
    signalText(unit, "channel unit");
    if (keys.has(key)) throw new TypeError("Duplicate channel key");
    keys.add(key);
    if (!(values instanceof Float32Array || values instanceof Float64Array) || !(values.buffer instanceof ArrayBuffer) || values.length !== count) {
      throw new TypeError("Channels require equally sized, non-shared Float32/Float64 arrays");
    }
    const views = viewsByBuffer.get(values.buffer);
    if (Array.isArray(views)) views.push(values);
    else viewsByBuffer.set(values.buffer, views ? [views, values] : values);
  }
  for (const views of viewsByBuffer.values()) {
    if (!Array.isArray(views)) continue;
    views.sort((left, right) => left.byteOffset - right.byteOffset);
    for (let i = 1; i < views.length; i++) {
      const previous = views[i - 1];
      if (previous.byteOffset + previous.byteLength > views[i].byteOffset) {
        throw new TypeError("Overlapping channel views are not supported");
      }
    }
  }
  if (!Number.isFinite(block.startTimeMs + count * 1e3 / block.sampleRateHz)) throw new RangeError("Block duration is not finite");
}

// src/processing/time-domain.ts
function detrend(values, mode = "constant") {
  integer(values.length, 0, 1048576, "sample count");
  if (!["constant", "linear"].includes(mode)) throw new TypeError("Unknown detrend mode");
  const output = Float64Array.from(values);
  for (let start = 0; start < values.length; ) {
    if (!Number.isFinite(values[start])) {
      start++;
      continue;
    }
    let end = start + 1;
    while (end < values.length && Number.isFinite(values[end])) end++;
    const count = end - start, center = (count - 1) / 2;
    let mean = 0, numerator = 0, denominator = 0;
    for (let i = start; i < end; i++) mean += (values[i] - mean) / (i - start + 1);
    if (mode === "linear") for (let i = start; i < end; i++) {
      const t = i - start - center;
      numerator += t * (values[i] - mean);
      denominator += t * t;
    }
    const slope = denominator ? numerator / denominator : 0;
    for (let i = start; i < end; i++) output[i] -= mean + slope * (i - start - center);
    start = end;
  }
  return output;
}
function findPeaks(values, options = {}) {
  const distance = integer(options.minDistanceSamples ?? 1, 1, 1048576, "minDistanceSamples"), radius = integer(options.prominenceRadius ?? 32, 1, 4096, "prominenceRadius");
  const height = options.minHeight ?? -Infinity, prominence = options.minProminence ?? 0;
  if (Number.isNaN(height) || !Number.isFinite(prominence) || prominence < 0) throw new RangeError("Invalid peak threshold");
  const candidates = [];
  for (let i = 1; i < values.length - 1; i++) {
    const value2 = values[i];
    if (!Number.isFinite(value2) || !(value2 > values[i - 1]) || value2 < height) continue;
    let end = i;
    while (end + 1 < values.length && values[end + 1] === value2) end++;
    if (!(value2 > values[end + 1])) {
      i = end;
      continue;
    }
    const index = Math.floor((i + end) / 2);
    let left = value2, right = value2;
    for (let k = i - 1; k >= Math.max(0, i - radius) && Number.isFinite(values[k]); k--) {
      if (values[k] > value2) break;
      left = Math.min(left, values[k]);
    }
    for (let k = end + 1; k <= Math.min(values.length - 1, end + radius) && Number.isFinite(values[k]); k++) {
      if (values[k] > value2) break;
      right = Math.min(right, values[k]);
    }
    const p = value2 - Math.max(left, right);
    if (p >= prominence) candidates.push({ index, value: value2, prominence: p });
    i = end;
  }
  candidates.sort((a, b) => b.value - a.value || a.index - b.index);
  const accepted = [], occupied = new Uint8Array(values.length);
  for (const candidate of candidates) {
    if (occupied[candidate.index]) continue;
    accepted.push(candidate);
    occupied.fill(1, Math.max(0, candidate.index - distance + 1), Math.min(values.length, candidate.index + distance));
  }
  return accepted.sort((a, b) => a.index - b.index);
}

// src/analysis/recording.ts
function recordingSampleCount(recording) {
  return recording.streams.reduce((n, b) => n + b.channels.reduce((m, c) => m + c.values.length, 0), 0);
}
function alignRecording(recording, recipe, maxSamples = 262144) {
  signalText(recording.id, "recording id");
  signalText(recording.clockId, "clock id");
  positive(recipe.analysisRateHz, "analysisRateHz");
  positive(recipe.lowpassHz, "lowpassHz");
  integer(recipe.channelKeys.length, 1, 32, "selected channels");
  integer(maxSamples, 1, 524288, "maxAlignedSamples");
  if (new Set(recipe.channelKeys).size !== recipe.channelKeys.length || recipe.lowpassHz > 0.45 * recipe.analysisRateHz) throw new RangeError("Duplicate roles or unsupported target passband");
  integer(recording.streams.length, 1, 16384, "stream blocks");
  let total = 0;
  for (const block of recording.streams) {
    validateBlock(block);
    total += block.channels[0].values.length * block.channels.length;
  }
  if (total > 8388608) throw new RangeError("Recording sample budget exceeded; register smaller sessions");
  const groups = recipe.channelKeys.map((key) => {
    signalText(key, "logical channel");
    const binding = recording.channels[key];
    if (!binding) throw new Error("Missing logical channel: " + key);
    const blocks = recording.streams.filter((b) => b.streamId === binding.streamId && b.channels.some((c) => c.key === binding.key));
    if (!blocks.length) throw new Error("No samples for channel: " + key);
    let unit;
    const segments = [], rates = [];
    const parts = blocks.map((block) => {
      const mapping = block.clockId === recording.clockId ? { offsetMs: 0, scale: 1 } : recording.clockMappings?.[block.clockId];
      if (!mapping) throw new Error("An explicit clock mapping is required for " + block.clockId);
      finite(mapping.offsetMs, "clock offset");
      positive(mapping.scale, "clock scale");
      const channel = block.channels.find((c) => c.key === binding.key);
      if (unit !== void 0 && unit !== channel.unit) throw new Error("Channel units changed within recording");
      unit = channel.unit;
      const rate = block.sampleRateHz / mapping.scale, start = mapping.offsetMs + mapping.scale * block.startTimeMs;
      finite(start, "mapped start");
      if (recipe.lowpassHz > 0.45 * rate) throw new RangeError("Source sampling rate cannot support the model passband: " + key);
      rates.push(rate);
      return { start, rate, values: channel.values, identity: JSON.stringify([block.source.targetUserId, block.source.connectionId, block.source.deviceId, block.source.transport, block.clockId]), sequence: block.sequence };
    }).sort((a, b) => a.start - b.start);
    for (const part of parts) {
      const previous = segments.at(-1), end = previous ? previous.start + previous.count * 1e3 / previous.rate : -Infinity;
      if (previous && part.identity !== previous.identity) throw new Error("Acquisition identity changed; use a separate recording or logical stream");
      if (part.start < end - 1e-3 * 1e3 / part.rate) throw new Error("Overlapping stream blocks");
      if (previous && previous.rate === part.rate && Math.abs(part.start - end) < 1e-3 * 1e3 / part.rate) {
        previous.chunks.push(part.values);
        previous.count += part.values.length;
      } else segments.push({ start: part.start, rate: part.rate, chunks: [part.values], count: part.values.length, identity: part.identity });
    }
    return { key, unit, segments, nativeRatesHz: [...new Set(rates)] };
  });
  const startTimeMs = Math.max(...groups.map((g) => g.segments[0].start));
  const endTimeMs = Math.min(...groups.map((g) => {
    const s = g.segments.at(-1);
    return s.start + s.count * 1e3 / s.rate;
  }));
  if (!(endTimeMs > startTimeMs)) throw new Error("Selected channels do not overlap in time");
  const count = Math.ceil((endTimeMs - startTimeMs) * recipe.analysisRateHz / 1e3 - 1e-8);
  integer(count, 1, maxSamples, "aligned sample count");
  if (count * groups.length > 4194304) throw new RangeError("Aligned channel budget exceeded");
  const channels = groups.map((group) => {
    let values = new Float64Array(count).fill(NaN);
    for (const segment of group.segments) {
      let input = segment.chunks[0];
      if (segment.chunks.length > 1) {
        const joined = new Float64Array(segment.count);
        let at = 0;
        for (const chunk of segment.chunks) {
          joined.set(chunk, at);
          at += chunk.length;
        }
        input = joined;
      }
      const begin = Math.max(0, Math.ceil((segment.start - startTimeMs) * recipe.analysisRateHz / 1e3 - 1e-7));
      const end = Math.min(count, Math.ceil((segment.start + segment.count * 1e3 / segment.rate - startTimeMs) * recipe.analysisRateHz / 1e3 - 1e-7));
      if (end <= begin) continue;
      const startSample = (startTimeMs + begin * 1e3 / recipe.analysisRateHz - segment.start) * segment.rate / 1e3;
      const sampled = resampleUniform(input, { sourceRateHz: segment.rate, targetRateHz: recipe.analysisRateHz, startSample, count: end - begin, cutoffHz: recipe.lowpassHz, edge: recipe.resamplingEdge });
      values.set(sampled, begin);
    }
    if (recipe.detrend && recipe.detrend !== "none") values = detrend(values, recipe.detrend);
    for (const spec of recipe.filters?.[group.key] || []) {
      const filter = createFilter(spec, recipe.analysisRateHz);
      for (let i = 0; i < values.length; i++) {
        if (!Number.isFinite(values[i])) {
          filter.reset();
          continue;
        }
        values[i] = filter.step(values[i]);
      }
    }
    return { key: group.key, unit: group.unit, values, nativeRatesHz: group.nativeRatesHz };
  });
  return { recordingId: recording.id, clockId: recording.clockId, startTimeMs, endTimeMs: startTimeMs + count * 1e3 / recipe.analysisRateHz, sampleRateHz: recipe.analysisRateHz, channels };
}
function annotationWindow(recording, startTimeMs, endTimeMs, count, edge = "missing") {
  finite(startTimeMs, "annotation start");
  finite(endTimeMs, "annotation end");
  integer(count, 8, 65536, "template samples");
  if (startTimeMs < recording.startTimeMs || endTimeMs > recording.endTimeMs + 1e-6 || endTimeMs <= startTimeMs) throw new RangeError("Annotation is outside its recording");
  const rate = count * 1e3 / (endTimeMs - startTimeMs), start = (startTimeMs - recording.startTimeMs) * recording.sampleRateHz / 1e3;
  return recording.channels.map((c) => resampleUniform(c.values, { sourceRateHz: recording.sampleRateHz, targetRateHz: rate, startSample: start, count, edge }));
}

// src/processing/spectrum.ts
function windowCoefficients(count, kind = "hann") {
  integer(count, 1, 1048576, "window length");
  if (!["hann", "hamming", "blackman", "rectangular"].includes(kind)) throw new TypeError("Unknown window");
  return Float64Array.from({ length: count }, (_, i) => {
    if (count === 1 || kind === "rectangular") return 1;
    const x = 2 * Math.PI * i / (count - 1);
    return kind === "hann" ? 0.5 - 0.5 * Math.cos(x) : kind === "hamming" ? 0.54 - 0.46 * Math.cos(x) : 0.42 - 0.5 * Math.cos(x) + 0.08 * Math.cos(2 * x);
  });
}
function nextPowerOfTwo(count) {
  integer(count, 1, 1048576, "FFT size");
  return 2 ** Math.ceil(Math.log2(count));
}
function fft(realInput, imaginaryInput, inverse = false) {
  const n = integer(realInput.length, 1, 1048576, "FFT size");
  if (n & n - 1 || imaginaryInput && imaginaryInput.length !== n) throw new RangeError("FFT requires matching power-of-two arrays");
  const real = Float64Array.from(realInput), imaginary = imaginaryInput ? Float64Array.from(imaginaryInput) : new Float64Array(n);
  for (let i = 0; i < n; i++) if (!Number.isFinite(real[i]) || !Number.isFinite(imaginary[i])) throw new RangeError("FFT samples must be finite");
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [real[i], real[j]] = [real[j], real[i]];
      [imaginary[i], imaginary[j]] = [imaginary[j], imaginary[i]];
    }
  }
  for (let size = 2; size <= n; size *= 2) {
    const angle = (inverse ? 2 : -2) * Math.PI / size, wr = Math.cos(angle), wi = Math.sin(angle);
    for (let start = 0; start < n; start += size) {
      let ar = 1, ai = 0;
      for (let k = 0; k < size / 2; k++) {
        const a = start + k, b = a + size / 2, br = ar * real[b] - ai * imaginary[b], bi = ar * imaginary[b] + ai * real[b];
        real[b] = real[a] - br;
        imaginary[b] = imaginary[a] - bi;
        real[a] += br;
        imaginary[a] += bi;
        const next = ar * wr - ai * wi;
        ai = ar * wi + ai * wr;
        ar = next;
      }
    }
  }
  if (inverse) for (let i = 0; i < n; i++) {
    real[i] /= n;
    imaginary[i] /= n;
  }
  return { real, imaginary };
}
function correlateValid(values, template, method = "auto") {
  const n = integer(values.length, 1, 524288, "signal length"), m = integer(template.length, 1, n, "template length");
  if (!["auto", "direct", "fft"].includes(method)) throw new TypeError("Unknown correlation method");
  for (let i = 0; i < n; i++) if (!Number.isFinite(values[i])) throw new RangeError("Correlation samples must be finite; mask gaps before correlation");
  for (let i = 0; i < m; i++) if (!Number.isFinite(template[i])) throw new RangeError("Correlation template must be finite");
  const result = new Float64Array(n - m + 1);
  if (method === "direct" || method === "auto" && n * m < 2e5) {
    for (let i = 0; i < result.length; i++) {
      let sum = 0;
      for (let j = 0; j < m; j++) sum += values[i + j] * template[j];
      result[i] = sum;
    }
    return result;
  }
  const size = nextPowerOfTwo(n + m - 1), a = new Float64Array(size), b = new Float64Array(size);
  for (let i = 0; i < n; i++) a[i] = values[i];
  for (let i = 0; i < m; i++) b[i] = template[m - 1 - i];
  const af = fft(a), bf = fft(b);
  for (let i = 0; i < size; i++) {
    const re = af.real[i] * bf.real[i] - af.imaginary[i] * bf.imaginary[i];
    af.imaginary[i] = af.real[i] * bf.imaginary[i] + af.imaginary[i] * bf.real[i];
    af.real[i] = re;
  }
  const convolution = fft(af.real, af.imaginary, true).real;
  for (let i = 0; i < result.length; i++) result[i] = convolution[i + m - 1];
  return result;
}
function welchSpectrum(values, sampleRateHz, options = {}) {
  positive(sampleRateHz, "sampleRateHz");
  integer(values.length, 2, 1048576, "sample count");
  const size = integer(options.segmentSamples ?? 2 ** Math.floor(Math.log2(Math.min(256, values.length))), 2, values.length, "segmentSamples");
  if (size & size - 1) throw new RangeError("Welch segment size must be a power of two");
  const overlap2 = integer(options.overlapSamples ?? size / 2, 0, size - 1, "overlapSamples"), taper = windowCoefficients(size, options.window), bins = size / 2 + 1;
  const density = new Float64Array(bins), energy = taper.reduce((sum, x) => sum + x * x, 0);
  if (!(energy > 0)) throw new RangeError("Window energy is zero");
  let segments = 0, skippedSegments = 0;
  for (let start = 0; start + size <= values.length; start += size - overlap2) {
    let mean = 0, valid = true;
    for (let i = 0; i < size; i++) {
      if (!Number.isFinite(values[start + i])) {
        valid = false;
        break;
      }
      mean += (values[start + i] - mean) / (i + 1);
    }
    if (!valid) {
      skippedSegments++;
      continue;
    }
    const input = Float64Array.from({ length: size }, (_, i) => (values[start + i] - mean) * taper[i]), transformed = fft(input);
    segments++;
    for (let i = 0; i < bins; i++) density[i] += (transformed.real[i] ** 2 + transformed.imaginary[i] ** 2) / (sampleRateHz * energy) * (i === 0 || i === size / 2 ? 1 : 2);
  }
  for (let i = 0; i < bins; i++) density[i] = segments ? density[i] / segments : NaN;
  return { frequenciesHz: Float64Array.from({ length: bins }, (_, i) => i * sampleRateHz / size), density, segments, skippedSegments, binWidthHz: sampleRateHz / size };
}

// src/analysis/features.ts
var eventFeatureNames = ["mean", "standardDeviation", "rms", "peakToPeak", "lineLengthPerSecond", "derivativeRms", "zeroCrossingsPerSecond", "spectralCentroidHz", "lowPowerFraction", "middlePowerFraction", "highPowerFraction"];
function eventFeatures(channels, sampleRateHz) {
  const output = new Float64Array(channels.length * eventFeatureNames.length);
  for (let ch = 0; ch < channels.length; ch++) {
    const values = channels[ch], stats = signalStats(values);
    if (values.length < 8 || stats.invalid) throw new Error("Feature window contains gaps or is too short");
    let length = 0, derivatives = 0, crossings = 0;
    for (let i = 1; i < values.length; i++) {
      const d = values[i] - values[i - 1];
      length += Math.abs(d);
      derivatives += d * d;
      if (values[i] - stats.mean >= 0 !== values[i - 1] - stats.mean >= 0) crossings++;
    }
    const spectrum = welchSpectrum(values, sampleRateHz), power = spectrum.density.reduce((s, v) => s + v, 0);
    let centroid = 0, low = 0, middle = 0, high = 0;
    for (let i = 0; i < spectrum.density.length; i++) {
      const f = spectrum.frequenciesHz[i], p = spectrum.density[i];
      centroid += f * p;
      if (f < 4) low += p;
      else if (f < 12) middle += p;
      else high += p;
    }
    const duration = values.length / sampleRateHz;
    output.set([
      stats.mean,
      Math.sqrt(stats.variance),
      stats.rms,
      stats.max - stats.min,
      length / duration,
      Math.sqrt(derivatives / Math.max(1, values.length - 1)) * sampleRateHz,
      crossings / duration,
      power > 1e-20 ? centroid / power : 0,
      power > 1e-20 ? low / power : 0,
      power > 1e-20 ? middle / power : 0,
      power > 1e-20 ? high / power : 0
    ], ch * eventFeatureNames.length);
  }
  return output;
}

// src/analysis/model.ts
function normalizedShape(values) {
  const stats = signalStats(values);
  if (stats.invalid) throw new Error("A labeled example crosses missing samples or a resampling edge");
  const norm = Math.sqrt(stats.variance * stats.count);
  return Float64Array.from(values, (x) => norm > 1e-12 ? (x - stats.mean) / norm : 0);
}
function shapeSimilarity(a, b) {
  let score = 0, channels = 0;
  for (let ch = 0; ch < a.length; ch++) {
    let dot = 0, aa = 0, bb = 0;
    for (let i = 0; i < a[ch].length; i++) {
      dot += a[ch][i] * b[ch][i];
      aa += a[ch][i] ** 2;
      bb += b[ch][i] ** 2;
    }
    if (aa > 1e-20 && bb > 1e-20) {
      score += dot / Math.sqrt(aa * bb);
      channels++;
    }
  }
  return channels ? score / channels : -1;
}
function trainEventModel(recordings, annotations, options) {
  if (!annotations.length) throw new Error("Label at least one event first");
  const recipe = structuredClone({ channelKeys: [...options.channelKeys], analysisRateHz: options.analysisRateHz, lowpassHz: options.lowpassHz, detrend: options.detrend, filters: options.filters, resamplingEdge: options.resamplingEdge });
  const capacity = integer(options.prototypesPerLabel ?? 4, 1, 16, "prototypesPerLabel"), budget = integer(options.maxModelSamples ?? 1048576, 1, 16777216, "maxModelSamples");
  const durationCapacity = integer(options.durationCandidatesPerLabel ?? 25, 3, 65, "durationCandidatesPerLabel");
  const sources = new Map(recordings.map((r) => [r.id, r]));
  if (sources.size !== recordings.length) throw new Error("Recording IDs must be unique");
  const prepared = /* @__PURE__ */ new Map(), groups = /* @__PURE__ */ new Map(), ids = /* @__PURE__ */ new Set(), intervals = /* @__PURE__ */ new Set();
  let units;
  for (const a of annotations) {
    signalText(a.id, "annotation id");
    signalText(a.label, "label");
    if (!["human", "starter"].includes(a.origin)) throw new Error("Predictions must be explicitly reviewed before training");
    if (ids.has(a.id)) throw new Error("Duplicate annotation ID");
    ids.add(a.id);
    const key = JSON.stringify([a.recordingId, a.startTimeMs, a.endTimeMs, a.label, [...a.channelKeys].sort()]);
    if (intervals.has(key)) throw new Error("Duplicate labeled interval");
    intervals.add(key);
    const source = sources.get(a.recordingId);
    if (!source || a.clockId !== source.clockId) throw new Error("Annotation recording or clock does not match");
    if (!recipe.channelKeys.every((k) => a.channelKeys.includes(k))) throw new Error("An annotation lacks a required channel; choose common roles or complete its labels");
    if (!Number.isFinite(a.startTimeMs) || !Number.isFinite(a.endTimeMs) || a.endTimeMs <= a.startTimeMs) throw new Error("Annotation requires a positive finite duration");
    integer(Math.round((a.endTimeMs - a.startTimeMs) * recipe.analysisRateHz / 1e3), 8, 65536, "annotation samples");
    if (!prepared.has(source.id)) prepared.set(source.id, alignRecording(source, recipe, options.maxAlignedSamples));
    const aligned = prepared.get(source.id), foundUnits = aligned.channels.map((c) => c.unit);
    if (units && foundUnits.some((unit, i) => unit !== units[i])) throw new Error("Training channel units differ; convert them explicitly before training");
    units = foundUnits;
    const rows = groups.get(a.label) || [];
    if (rows.length && !!rows[0].background !== !!a.background) throw new Error("One label cannot be both event and background");
    rows.push(a);
    groups.set(a.label, rows);
  }
  if (![...groups.values()].some((rows) => !rows[0].background)) throw new Error("Label at least one non-background event");
  const classes = [];
  let allocated = 0, featureCount = 0, featureMean, featureM2;
  for (const [label, examples] of groups) {
    const durations = examples.map((a) => a.endTimeMs - a.startTimeMs).sort((a, b) => a - b), mid = Math.floor(durations.length / 2);
    const durationMs = durations.length % 2 ? durations[mid] : (durations[mid - 1] + durations[mid]) / 2;
    const n = integer(Math.round(durationMs * recipe.analysisRateHz / 1e3), 8, 65536, "template samples");
    const distinct = [...new Set(durations)], candidates = distinct.flatMap((d) => [d * 0.8, d, d * 1.2]);
    if (distinct.length > 1) {
      const low = distinct[0] * 0.8, high = distinct.at(-1) * 1.2;
      for (let i = 0; i < durationCapacity; i++) candidates.push(low * (high / low) ** (i / (durationCapacity - 1)));
    }
    const observed = [...new Set(candidates.map((d) => Math.min(65536, Math.max(8, Math.round(d * recipe.analysisRateHz / 1e3)))))].sort((a, b) => a - b);
    const selected2 = observed.length <= durationCapacity ? observed : Array.from({ length: durationCapacity }, (_, i) => observed[Math.round(i * (observed.length - 1) / (durationCapacity - 1))]);
    const entry = { label, background: !!examples[0].background, exampleCount: 0, durationMs: n * 1e3 / recipe.analysisRateHz, durationCandidatesMs: selected2.map((n2) => n2 * 1e3 / recipe.analysisRateHz), prototypes: [], featureMean: new Float64Array(0) };
    for (const a of examples) {
      const aligned = prepared.get(a.recordingId), duration = a.endTimeMs - a.startTimeMs;
      const physicalCount = Math.round(duration * recipe.analysisRateHz / 1e3);
      const physicalRate = physicalCount * 1e3 / duration;
      const physical = annotationWindow(aligned, a.startTimeMs, a.endTimeMs, physicalCount, recipe.resamplingEdge);
      const features = eventFeatures(physical, physicalRate);
      const shape = physical.map((values) => normalizedShape(physicalCount === n ? values : resampleUniform(values, { sourceRateHz: physicalRate, targetRateHz: n * 1e3 / duration, count: n, edge: "extend" })));
      if (!featureMean) {
        featureMean = new Float64Array(features.length);
        featureM2 = new Float64Array(features.length);
      }
      if (!entry.featureMean.length) entry.featureMean = new Float64Array(features.length);
      featureCount++;
      entry.exampleCount++;
      for (let i = 0; i < features.length; i++) {
        const d = features[i] - featureMean[i];
        featureMean[i] += d / featureCount;
        featureM2[i] += d * (features[i] - featureMean[i]);
        entry.featureMean[i] += (features[i] - entry.featureMean[i]) / entry.exampleCount;
      }
      if (!shape.some((ch) => ch.some((x) => x !== 0))) continue;
      let best = -1, similarity = -Infinity;
      for (let i = 0; i < entry.prototypes.length; i++) {
        const s = shapeSimilarity(shape, entry.prototypes[i].channels);
        if (s > similarity) {
          similarity = s;
          best = i;
        }
      }
      if (best < 0 || entry.prototypes.length < capacity && similarity < 0.9) {
        allocated += n * shape.length;
        if (allocated > budget) throw new RangeError("Model waveform budget exceeded; lower analysis rate, label duration or prototypes per label");
        entry.prototypes.push({ count: 1, channels: shape });
      } else {
        const prototype = entry.prototypes[best];
        prototype.count++;
        for (let ch = 0; ch < shape.length; ch++) for (let i = 0; i < n; i++) prototype.channels[ch][i] += (shape[ch][i] - prototype.channels[ch][i]) / prototype.count;
      }
    }
    classes.push(entry);
  }
  const scale = Float64Array.from(featureM2, (value2, i) => Math.max(1e-6, Math.abs(featureMean[i]) * 1e-4, Math.sqrt(value2 / Math.max(1, featureCount - 1))));
  const id = options.id ?? "events-" + Date.now().toString(36);
  signalText(id, "model id");
  return { version: 1, id, recipe, units, annotationCount: annotations.length, trainingRecordingIds: [...prepared.keys()], classes, featureMean, featureScale: scale };
}
function featureScoresFromVector(model, features) {
  if (features.length !== model.featureScale.length) throw new Error("Feature order/dimension mismatch");
  return Float64Array.from(model.classes, (cls) => {
    let distance = 0;
    for (let i = 0; i < features.length; i++) distance += ((features[i] - cls.featureMean[i]) / model.featureScale[i]) ** 2;
    return 1 / (1 + Math.sqrt(distance / features.length));
  });
}

// src/analysis/scanner.ts
function normalizedCorrelation(channels, template) {
  if (!channels.length || channels.length !== template.length) throw new Error("Template channel mismatch");
  const n = channels[0].length, m = template[0].length;
  if (m > n) return new Float64Array(0);
  const score = new Float64Array(n - m + 1), valid = new Uint8Array(score.length).fill(1);
  let used = 0;
  for (let ch = 0; ch < channels.length; ch++) {
    if (channels[ch].length !== n || template[ch].length !== m) throw new Error("Template sample mismatch");
    const shape = normalizedShape(template[ch]), active = shape.some((x) => x !== 0);
    let mean = 0, count = 0;
    for (const x of channels[ch]) if (Number.isFinite(x)) {
      count++;
      mean += (x - mean) / count;
    }
    const input = Float64Array.from(channels[ch], (x) => Number.isFinite(x) ? x - mean : 0), sums = new Float64Array(n + 1), squares = new Float64Array(n + 1), missing = new Uint32Array(n + 1);
    for (let i = 0; i < n; i++) {
      sums[i + 1] = sums[i] + input[i];
      squares[i + 1] = squares[i] + input[i] ** 2;
      missing[i + 1] = missing[i] + Number(!Number.isFinite(channels[ch][i]));
    }
    const dot = active ? correlateValid(input, shape) : void 0;
    if (active) used++;
    for (let i = 0; i < score.length; i++) {
      if (missing[i + m] !== missing[i]) {
        valid[i] = 0;
        continue;
      }
      if (!dot) continue;
      const sum = sums[i + m] - sums[i], energy = Math.max(0, squares[i + m] - squares[i] - sum * sum / m);
      score[i] += energy > 1e-20 ? Math.max(-1, Math.min(1, dot[i] / Math.sqrt(energy))) : 0;
    }
  }
  for (let i = 0; i < score.length; i++) score[i] = used && valid[i] ? score[i] / used : NaN;
  return score;
}
async function scanEventModel(model, recording, options = {}, backends = {}) {
  const started = performance.now();
  if (model.version !== 1 || !model.classes.length || model.units.length !== model.recipe.channelKeys.length) throw new Error("Invalid event model");
  const aligned = alignRecording(recording, model.recipe, options.maxAlignedSamples);
  if (aligned.channels.some((c, i) => c.unit !== model.units[i])) throw new Error("Prediction channel units differ from training");
  const method = options.method ?? "template";
  if (!["template", "features"].includes(method)) throw new TypeError("Unknown event method");
  const { templateMatcher: matcher, featureClassifier } = backends;
  if (featureClassifier && (featureClassifier.labels.length !== model.classes.length || featureClassifier.labels.some((label, i) => label !== model.classes[i].label))) throw new Error("Classifier labels/order differ from the event model");
  if (method === "template" && model.classes.some((c) => !c.background && !c.prototypes.length)) throw new Error("An event has no varying waveform; use features or label a complete shape");
  const threshold = finite(options.threshold ?? (method === "template" ? 0.72 : 0.6), "threshold"), margin = finite(options.minMargin ?? 0.02, "minMargin");
  if (options.allowConcurrentLabels !== void 0 && typeof options.allowConcurrentLabels !== "boolean") throw new TypeError("allowConcurrentLabels must be boolean");
  if (threshold < 0 || threshold > 1 || margin < 0 || margin > 2) throw new RangeError("Invalid classification threshold");
  if (options.durationScales && (!options.durationScales.length || options.durationScales.length > 65 || options.durationScales.some((s) => !Number.isFinite(s) || s < 0.1 || s > 10))) throw new RangeError("Duration scales must be in .1..10 (at most 65)");
  const rate = aligned.sampleRateHz, n = aligned.channels[0].values.length, all = aligned.channels.map((c) => c.values), score = new Float64Array(n).fill(NaN);
  if (n * model.classes.length > 16777216) throw new RangeError("Score-map budget exceeded; scan smaller recording chunks");
  const step = Math.max(1, Math.round((options.stepMs ?? 1e3 / rate) * rate / 1e3));
  integer(step, 1, n, "scan step");
  const classScores = model.classes.map(() => new Float64Array(n).fill(NaN)), lengths = model.classes.map(() => new Uint32Array(n));
  let scannedWindows = 0;
  for (let ci = 0; ci < model.classes.length; ci++) {
    const cls = model.classes[ci];
    const scales = options.durationScales ?? cls.durationCandidatesMs.map((d) => d / cls.durationMs);
    for (const scale of scales) {
      const m = Math.round(cls.durationMs * rate / 1e3 * scale);
      integer(m, 8, 65536, "scan window");
      if (m > n) continue;
      if (method === "template") {
        for (const prototype of cls.prototypes) {
          if (prototype.channels.length !== all.length) throw new Error("Invalid model prototype");
          const shaped = prototype.channels.map((values) => normalizedShape(resampleUniform(values, { sourceRateHz: rate, targetRateHz: rate * scale, count: m, edge: "extend" })));
          const similarities = matcher ? await matcher.match(all, shaped) : normalizedCorrelation(all, shaped);
          if (similarities.length !== n - m + 1) throw new Error("Matcher returned an invalid result length");
          for (let i = 0; i < similarities.length; i += step) {
            scannedWindows++;
            const s = similarities[i];
            if (!Number.isFinite(s)) continue;
            if (!Number.isFinite(classScores[ci][i]) || s > classScores[ci][i]) {
              classScores[ci][i] = s;
              lengths[ci][i] = m;
            }
          }
        }
      } else {
        if (Math.ceil((n - m + 1) / step) * m * all.length > 3e7) throw new RangeError("Feature scan budget exceeded; increase stepMs or use template matching");
        const indices = [], rows = [];
        const flush = async () => {
          if (!indices.length) return;
          const featureCount = rows[0].length, matrix = new Float64Array(rows.length * featureCount);
          rows.forEach((row, i) => matrix.set(row, i * featureCount));
          const predictions = featureClassifier ? await featureClassifier.predictBatch(matrix, rows.length, featureCount) : void 0;
          if (predictions && (predictions.length !== rows.length * model.classes.length || predictions.some((x) => !Number.isFinite(x) || x < 0 || x > 1))) throw new Error("Classifier returned invalid scores");
          for (let row = 0; row < indices.length; row++) {
            const i = indices[row], s = predictions ? predictions[row * model.classes.length + ci] : featureScoresFromVector(model, rows[row])[ci];
            if (!Number.isFinite(classScores[ci][i]) || s > classScores[ci][i]) {
              classScores[ci][i] = s;
              lengths[ci][i] = m;
            }
          }
          rows.length = 0;
          indices.length = 0;
        };
        for (let i = 0; i + m <= n; i += step) {
          scannedWindows++;
          const window = all.map((values) => values.subarray(i, i + m));
          if (window.some((values) => values.some((x) => !Number.isFinite(x)))) continue;
          indices.push(i);
          rows.push(eventFeatures(window, rate));
          if (rows.length >= 256) await flush();
        }
        await flush();
      }
    }
  }
  const overlapLimit = options.maxOverlapFraction ?? 0.5;
  if (!Number.isFinite(overlapLimit) || overlapLimit < 0 || overlapLimit > 1) throw new RangeError("Invalid event overlap fraction");
  const events = [];
  let invalidWindows = 0;
  for (let i = 0; i < n; i += step) {
    let best = -Infinity;
    for (let ci = 0; ci < model.classes.length; ci++) if (!model.classes[ci].background && Number.isFinite(classScores[ci][i])) best = Math.max(best, classScores[ci][i]);
    if (best === -Infinity) invalidWindows++;
    else score[i] = best;
  }
  for (let ci = 0; ci < model.classes.length; ci++) {
    const cls = model.classes[ci];
    if (cls.background) continue;
    const dense = new Float64Array(Math.ceil(n / step)).fill(NaN);
    for (let i = 0; i < n; i += step) {
      const own = classScores[ci][i];
      let competitor = -Infinity;
      for (let other = 0; other < model.classes.length; other++) if (other !== ci && (!options.allowConcurrentLabels || model.classes[other].background) && Number.isFinite(classScores[other][i])) competitor = Math.max(competitor, classScores[other][i]);
      if (Number.isFinite(own)) dense[i / step] = competitor === -Infinity || own - competitor >= margin ? own : -1;
    }
    const refractory = options.refractoryMs ?? Math.min(...cls.durationCandidatesMs) * 0.5;
    if (!Number.isFinite(refractory) || refractory < 0) throw new RangeError("Invalid refractory time");
    const peaks = findPeaks(dense, { minHeight: threshold, minDistanceSamples: Math.max(1, Math.round(refractory * rate / (1e3 * step))), prominenceRadius: 32 });
    const proposals = peaks.map((peak) => {
      const index = peak.index * step;
      return {
        recordingId: recording.id,
        clockId: recording.clockId,
        modelId: model.id,
        label: cls.label,
        startTimeMs: aligned.startTimeMs + index * 1e3 / rate,
        endTimeMs: aligned.startTimeMs + (index + lengths[ci][index]) * 1e3 / rate,
        score: peak.value,
        channelKeys: [...model.recipe.channelKeys]
      };
    }).sort((a, b) => b.score - a.score);
    const accepted = [];
    for (const proposal of proposals) {
      const duplicate = overlapLimit < 1 && accepted.some((other) => Math.max(0, Math.min(proposal.endTimeMs, other.endTimeMs) - Math.max(proposal.startTimeMs, other.startTimeMs)) > overlapLimit * Math.min(proposal.endTimeMs - proposal.startTimeMs, other.endTimeMs - other.startTimeMs));
      if (!duplicate) accepted.push(proposal);
    }
    events.push(...accepted);
  }
  return {
    recordingId: recording.id,
    modelId: model.id,
    method,
    events: events.sort((a, b) => a.startTimeMs - b.startTimeMs || a.label.localeCompare(b.label)),
    startTimeMs: aligned.startTimeMs,
    sampleRateHz: rate / step,
    score: Float64Array.from({ length: Math.ceil(n / step) }, (_, i) => score[i * step]),
    invalidWindows,
    scannedWindows,
    elapsedMs: performance.now() - started
  };
}

// src/analysis/artifacts.ts
function filterLabeledArtifacts(signal, intervals, options) {
  const { sampleRateHz: fs, startTimeMs: start } = signal, n = signal.values.length;
  const method = options.method ?? "mask", context = options.contextSamples ?? 3, maximum = options.maxInterpolationMs ?? 2e3;
  const through = options.receivedThroughTimeMs ?? start + (n - 1) * 1e3 / fs;
  if (!Number.isFinite(fs) || fs <= 0 || !Number.isFinite(start) || !Number.isFinite(through) || !Number.isInteger(n) || n < 1 || n > 1048576 || !Number.isInteger(context) || context < 1 || context > 1024 || !Number.isFinite(maximum) || maximum < 0 || !["mask", "interpolate"].includes(method)) throw Error("Invalid artifact filter options or sample budget");
  if (intervals.length > 16384) throw Error("Artifact interval budget exceeded");
  const wanted = new Set(options.labels), available = Math.max(0, Math.min(n, Math.floor((through - start) * fs / 1e3 + 1e-8) + 1));
  const selected2 = intervals.filter((e) => wanted.has(e.label) && e.recordingId === signal.recordingId && e.clockId === signal.clockId && e.channelKeys.includes(signal.channelKey));
  const ranges = selected2.map((e) => {
    if (!Number.isFinite(e.startTimeMs) || !Number.isFinite(e.endTimeMs) || e.endTimeMs <= e.startTimeMs) throw Error("Invalid artifact interval");
    return { begin: Math.max(0, Math.ceil((e.startTimeMs - start) * fs / 1e3 - 1e-8)), end: Math.min(available, Math.ceil((e.endTimeMs - start) * fs / 1e3 - 1e-8)), requestedStart: e.startTimeMs, requestedEnd: e.endTimeMs, labels: [e.label] };
  }).filter((r) => r.end > r.begin).sort((a, b) => a.begin - b.begin);
  const merged = [];
  for (const range of ranges) {
    const previous = merged.at(-1);
    if (previous && range.begin <= previous.end) {
      previous.end = Math.max(previous.end, range.end);
      previous.requestedStart = Math.min(previous.requestedStart, range.requestedStart);
      previous.requestedEnd = Math.max(previous.requestedEnd, range.requestedEnd);
      previous.labels = [.../* @__PURE__ */ new Set([...previous.labels, ...range.labels])];
    } else merged.push({ ...range });
  }
  const values = Float64Array.from(signal.values), mask = new Uint8Array(n), replacements = [];
  for (const r of merged) {
    mask.fill(1, r.begin, r.end);
    values.fill(NaN, r.begin, r.end);
  }
  for (const r of merged) {
    const result = { startTimeMs: start + r.begin * 1e3 / fs, endTimeMs: start + r.end * 1e3 / fs, labels: r.labels, status: "masked" };
    replacements.push(result);
    if (method === "mask") {
      result.reason = "mask-requested";
      continue;
    }
    if (r.requestedEnd - r.requestedStart > maximum) {
      result.reason = "too-long";
      continue;
    }
    if (r.end + context > available || r.requestedEnd > through) {
      result.status = "pending";
      result.reason = "missing-context";
      continue;
    }
    if (r.begin < context) {
      result.reason = "missing-context";
      continue;
    }
    const indices = [...Array.from({ length: context }, (_, i) => r.begin - context + i), ...Array.from({ length: context }, (_, i) => r.end + i)];
    if (indices.some((i) => mask[i] || !Number.isFinite(signal.values[i]))) {
      result.reason = "missing-context";
      continue;
    }
    const left = signal.values[r.begin - 1], right = signal.values[r.end], length = r.end - r.begin;
    for (let i = 0; i < length; i++) {
      values[r.begin + i] = left + (right - left) * (i + 1) / (length + 1);
      mask[r.begin + i] = 2;
    }
    result.status = "estimated";
  }
  return { values, mask, replacements };
}

// src/analysis/artifact-subtraction.ts
function validatePair(signal, reference, through) {
  if (signal.clockId !== reference.clockId || signal.recordingId !== reference.recordingId) throw Error("Reference subtraction requires a shared recording and clock");
  for (const s of [signal, reference]) if (!Number.isFinite(s.startTimeMs) || !Number.isFinite(s.sampleRateHz) || s.sampleRateHz <= 0 || !Number.isInteger(s.values.length) || s.values.length < 1 || s.values.length > 1048576) throw Error("Invalid reference signal or sample budget");
  const arrival = through ?? Math.min(...[signal, reference].map((s) => s.startTimeMs + (s.values.length - 1) * 1e3 / s.sampleRateHz));
  if (!Number.isFinite(arrival)) throw Error("Invalid reference arrival boundary");
  return arrival;
}
function sample(s, time, through) {
  const p = (time - s.startTimeMs) * s.sampleRateHz / 1e3, left = Math.floor(p + 1e-8), f = Math.max(0, p - left), right = f > 1e-7 ? left + 1 : left;
  if (left < 0 || right >= s.values.length || s.startTimeMs + right * 1e3 / s.sampleRateHz > through + 1e-7) return NaN;
  return s.values[left] * (1 - f) + s.values[right] * f;
}
var median = (xs) => {
  const sorted = [...xs].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
};
function lagGrid(signal, reference, maximum) {
  if (!Number.isFinite(maximum) || maximum < 0 || maximum > 1e4) throw Error("Invalid reference lag limit");
  const dt = 1e3 / Math.min(signal.sampleRateHz, reference.sampleRateHz), steps = Math.floor(maximum / dt);
  if (steps > 128) throw Error("Reference lag search budget exceeded");
  return Array.from({ length: 2 * steps + 1 }, (_, i) => (i - steps) * dt);
}
function referenceEpisode(signal, reference, begin, end, lag, context, through) {
  const dt = 1e3 / signal.sampleRateHz, time = (i) => signal.startTimeMs + i * dt - lag;
  const left = Array.from({ length: context }, (_, i) => sample(reference, time(begin - 1 - i), through));
  const right = Array.from({ length: context }, (_, i) => sample(reference, time(end + i), through));
  if ([...left, ...right].some((x) => !Number.isFinite(x))) return null;
  const baseline = median([...left, ...right]);
  const xs = Array.from({ length: end - begin }, (_, i) => sample(reference, time(begin + i), through) - baseline);
  return xs.every(Number.isFinite) ? xs : null;
}
function fitArtifactReferenceModel(signal, reference, intervals, options) {
  const through = validatePair(signal, reference, options.receivedThroughTimeMs), context = options.contextSamples ?? 3, minimum = options.minimumEpisodes ?? 3, maximum = options.maxLagMs ?? 1e3;
  if (!Number.isInteger(minimum) || minimum < 3 || minimum > 1024) throw Error("Invalid minimum calibration episodes");
  const lags = lagGrid(signal, reference, maximum);
  const masked = filterLabeledArtifacts(signal, intervals, { labels: options.labels, method: "interpolate", contextSamples: context, maxInterpolationMs: 12e4, receivedThroughTimeMs: through });
  const gains = [];
  let work = 0;
  for (const r of masked.replacements) {
    if (r.status !== "estimated") continue;
    const begin = Math.round((r.startTimeMs - signal.startTimeMs) * signal.sampleRateHz / 1e3), end = Math.round((r.endTimeMs - signal.startTimeMs) * signal.sampleRateHz / 1e3);
    if (end - begin < 8) continue;
    work += (end - begin) * lags.length;
    if (work > 4194304) throw Error("Reference calibration work budget exceeded");
    const ys = Array.from({ length: end - begin }, (_, i) => signal.values[begin + i] - masked.values[begin + i]);
    if (!ys.every(Number.isFinite)) continue;
    const energy = ys.reduce((a, b) => a + b * b, 0);
    let best = Infinity, gain = 0;
    for (const lag of lags) {
      const xs = referenceEpisode(signal, reference, begin, end, lag, context, through);
      if (!xs) continue;
      const xx = xs.reduce((a, b) => a + b * b, 0), xy = xs.reduce((a, b, i) => a + b * ys[i], 0);
      if (xx < 1e-12 || xy <= 0) continue;
      const g = xy / xx, error = xs.reduce((a, b, i) => a + (ys[i] - g * b) ** 2, 0);
      if (error < best) {
        best = error;
        gain = g;
      }
    }
    if (gain > 0 && best < 0.4 * energy) gains.push(gain);
  }
  if (gains.length < minimum) return null;
  const center = median(gains), consistent = gains.filter((g) => g >= 0.5 * center && g <= 1.5 * center);
  if (consistent.length < minimum) return null;
  return { version: 1, signalChannel: signal.channelKey, referenceChannel: reference.channelKey, labels: [...options.labels], gain: median(consistent), calibrationEpisodes: consistent.length, maxLagMs: maximum };
}
function filterReferenceArtifacts(signal, reference, intervals, model, options) {
  const through = validatePair(signal, reference, options.receivedThroughTimeMs);
  if (model.version !== 1 || model.signalChannel !== signal.channelKey || model.referenceChannel !== reference.channelKey || !Number.isFinite(model.gain) || model.gain <= 0 || !Number.isInteger(model.calibrationEpisodes) || model.calibrationEpisodes < 3 || !Array.isArray(model.labels)) throw Error("Invalid or incompatible reference calibration");
  const lags = lagGrid(signal, reference, model.maxLagMs), context = options.contextSamples ?? 3;
  const result = filterLabeledArtifacts(signal, intervals, { ...options, method: "interpolate", receivedThroughTimeMs: through });
  let work = 0;
  for (const r of result.replacements) {
    if (r.status !== "estimated") continue;
    const begin = Math.round((r.startTimeMs - signal.startTimeMs) * signal.sampleRateHz / 1e3), end = Math.round((r.endTimeMs - signal.startTimeMs) * signal.sampleRateHz / 1e3);
    work += (end - begin) * lags.length;
    if (work > 4194304) throw Error("Reference subtraction work budget exceeded");
    let best = Infinity, bestValues = null, bestLag = 0;
    if (r.labels.every((label) => model.labels.includes(label)) && end - begin >= 8) for (const lag of lags) {
      const xs = referenceEpisode(signal, reference, begin, end, lag, context, through);
      if (!xs) continue;
      const ys = xs.map((x, i) => signal.values[begin + i] - model.gain * x);
      if (!ys.every(Number.isFinite)) continue;
      const path = [signal.values[begin - 1], ...ys, signal.values[end]];
      let error = 0;
      for (let i = 1; i + 1 < path.length; i++) error += (path[i - 1] - 2 * path[i] + path[i + 1]) ** 2;
      if (error < best) {
        best = error;
        bestValues = ys;
        bestLag = lag;
      }
    }
    if (!bestValues) {
      result.values.fill(NaN, begin, end);
      result.mask.fill(1, begin, end);
      r.status = "masked";
      r.reason = "missing-reference";
      continue;
    }
    result.values.set(bestValues, begin);
    r.referenceGain = model.gain;
    r.referenceLagMs = bestLag;
  }
  return result;
}

// src/analysis/artifact-fir.ts
function createAdaptiveArtifactFilter(options) {
  const channels = options.referenceCount, taps = options.taps ?? 9, mu = options.stepSize ?? 0.05, leakage = options.leakage ?? 0.99999, epsilon = options.epsilon ?? 1e-8;
  if (!Number.isInteger(channels) || channels < 1 || channels > 8 || !Number.isInteger(taps) || taps < 1 || taps > 64 || channels * taps > 256 || !Number.isFinite(mu) || mu <= 0 || mu >= 2 || !Number.isFinite(leakage) || leakage <= 0 || leakage > 1 || !Number.isFinite(epsilon) || epsilon <= 0) throw Error("Invalid adaptive artifact options");
  const weights = new Float64Array(channels * taps), history = new Float64Array(weights.length);
  if (options.weights) {
    if (options.weights.length !== weights.length || Array.from(options.weights).some((x) => !Number.isFinite(x))) throw Error("Invalid adaptive weights");
    weights.set(options.weights);
  }
  let head = 0, seen = 0, updates = 0, prediction = NaN;
  return {
    step(value2, references, adapt = false) {
      if (references.length !== channels) throw Error("Reference dimension changed");
      let finite2 = Number.isFinite(value2);
      for (let c = 0; c < channels; c++) if (!Number.isFinite(references[c])) finite2 = false;
      if (!finite2) {
        history.fill(0);
        head = seen = 0;
        prediction = NaN;
        return NaN;
      }
      for (let c = 0; c < channels; c++) history[c * taps + head] = references[c];
      prediction = 0;
      let energy = epsilon;
      for (let c = 0; c < channels; c++) for (let k = 0; k < taps; k++) {
        const x = history[c * taps + (head - k + taps) % taps];
        prediction += weights[c * taps + k] * x;
        energy += x * x;
      }
      const residual = value2 - prediction;
      if (adapt && seen + 1 >= taps) {
        const scale = mu * residual / energy;
        for (let c = 0; c < channels; c++) for (let k = 0; k < taps; k++) weights[c * taps + k] = leakage * weights[c * taps + k] + scale * history[c * taps + (head - k + taps) % taps];
        updates++;
      }
      head = (head + 1) % taps;
      seen++;
      return seen >= taps && Number.isFinite(residual) ? residual : NaN;
    },
    get prediction() {
      return prediction;
    },
    get updates() {
      return updates;
    },
    snapshot: () => weights.slice(),
    reset(clearWeights = false) {
      history.fill(0);
      head = seen = 0;
      prediction = NaN;
      if (clearWeights) {
        weights.fill(0);
        updates = 0;
      }
    }
  };
}
function validateSignals(signal, references, through) {
  if (!references.length || references.length > 8 || new Set(references.map((r) => r.channelKey)).size !== references.length) throw Error("Invalid FIR reference channels");
  for (const s of [signal, ...references]) {
    if (s.recordingId !== signal.recordingId || s.clockId !== signal.clockId) throw Error("FIR references need a shared recording and clock");
    if (!Number.isFinite(s.sampleRateHz) || s.sampleRateHz <= 0 || !Number.isFinite(s.startTimeMs) || !Number.isInteger(s.values.length) || s.values.length < 1 || s.values.length > 1048576) throw Error("Invalid FIR signal or sample budget");
  }
  const arrival = through ?? Math.min(...[signal, ...references].map((s) => s.startTimeMs + (s.values.length - 1) * 1e3 / s.sampleRateHz));
  if (!Number.isFinite(arrival)) throw Error("Invalid FIR arrival boundary");
  return arrival;
}
function past(s, time, through) {
  const i = Math.floor((time - s.startTimeMs) * s.sampleRateHz / 1e3 + 1e-7);
  return time > through + 1e-7 || i < 0 || i >= s.values.length ? NaN : s.values[i];
}
function selected(signal, intervals, labels, through) {
  if (intervals.length > 16384) throw Error("FIR interval budget exceeded");
  const rows = intervals.filter((e) => e.recordingId === signal.recordingId && e.clockId === signal.clockId && e.channelKeys.includes(signal.channelKey) && labels.includes(e.label)).sort((a, b) => a.startTimeMs - b.startTimeMs);
  const merged = [];
  for (const e of rows) {
    if (!Number.isFinite(e.startTimeMs) || !Number.isFinite(e.endTimeMs) || e.endTimeMs <= e.startTimeMs) throw Error("Invalid FIR interval");
    if (e.endTimeMs > through || e.startTimeMs < signal.startTimeMs) continue;
    const previous = merged.at(-1);
    if (previous && e.startTimeMs <= previous.endTimeMs) previous.endTimeMs = Math.max(previous.endTimeMs, e.endTimeMs);
    else merged.push({ ...e });
  }
  return merged;
}
function fitArtifactFirModel(signal, references, intervals, options) {
  const through = validateSignals(signal, references, options.receivedThroughTimeMs), rate = options.sampleRateHz ?? Math.min(signal.sampleRateHz, ...references.map((r) => r.sampleRateHz));
  const taps = options.taps ?? 9, epochs = options.epochs ?? 6, minimum = options.minimumValidationReduction ?? 0.05, backgroundLimit = options.maximumBackgroundChangeRatio ?? 0.25;
  if (!Number.isFinite(rate) || rate < 1 || rate > 250 || rate > Math.min(signal.sampleRateHz, ...references.map((r) => r.sampleRateHz)) || !Number.isInteger(epochs) || epochs < 1 || epochs > 32 || !Number.isFinite(minimum) || minimum < 0 || minimum >= 1 || !Number.isFinite(backgroundLimit) || backgroundLimit < 0 || backgroundLimit > 1) throw Error("Invalid FIR calibration options");
  createAdaptiveArtifactFilter({ referenceCount: references.length, taps, stepSize: options.stepSize });
  const episodes = selected(signal, intervals, options.labels, through), background = selected(signal, intervals, options.backgroundLabels ?? [], through);
  const validationCount = Math.max(2, Math.ceil(episodes.length / 3)), split = episodes.length - validationCount;
  const result = { model: null, reason: "insufficient-episodes", trainingEpisodes: Math.max(0, split), validationEpisodes: Math.min(episodes.length, validationCount), trainingSamples: 0, validationReduction: null, backgroundChangeRatio: null };
  if (split < 4 || background.length < 2) return result;
  if (background.some((b) => episodes.some((e) => b.startTimeMs < e.endTimeMs && b.endTimeMs > e.startTimeMs))) throw Error("FIR motion and background labels overlap");
  const dt = 1e3 / rate, train = episodes.slice(0, split), validation = episodes.slice(split);
  const count = [...episodes, ...background].reduce((s, e) => s + Math.ceil((e.endTimeMs - e.startTimeMs) / dt), 0);
  if (count * references.length * taps * epochs > 16e6) throw Error("FIR calibration work budget exceeded");
  const scales = references.map((r) => {
    let energy = 0, n = 0;
    for (const e of train) for (let t = e.startTimeMs; t < e.endTimeMs; t += dt) {
      const x = past(r, t, through);
      if (Number.isFinite(x)) {
        energy += x * x;
        n++;
      }
    }
    return n ? Math.sqrt(energy / n) : 0;
  });
  if (scales.some((s) => !Number.isFinite(s) || s < 1e-10)) {
    result.reason = "insufficient-data";
    return result;
  }
  const filter = createAdaptiveArtifactFilter({ referenceCount: references.length, taps, stepSize: options.stepSize }), vector = new Float64Array(references.length);
  function visit(e, adapt) {
    filter.reset();
    let rawEnergy2 = 0, residualEnergy2 = 0, predictionEnergy = 0, n = 0;
    for (let i = 0, t = e.startTimeMs; t < e.endTimeMs - 1e-7; i++, t = e.startTimeMs + i * dt) {
      references.forEach((r, c) => {
        vector[c] = past(r, t, through) / scales[c];
      });
      const y = past(signal, t, through), residual = filter.step(y, vector, adapt);
      if (i < taps - 1 || !Number.isFinite(residual)) continue;
      rawEnergy2 += y * y;
      residualEnergy2 += residual * residual;
      predictionEnergy += filter.prediction ** 2;
      n++;
    }
    return { rawEnergy: rawEnergy2, residualEnergy: residualEnergy2, predictionEnergy, n };
  }
  for (let epoch = 0; epoch < epochs; epoch++) for (const e of train) {
    const v = visit(e, true);
    if (epoch === 0) result.trainingSamples += v.n;
  }
  if (result.trainingSamples < 10 * references.length * taps) {
    result.reason = "insufficient-data";
    return result;
  }
  let rawEnergy = 0, residualEnergy = 0, valid = 0;
  for (const e of validation) {
    const v = visit(e, false);
    rawEnergy += v.rawEnergy;
    residualEnergy += v.residualEnergy;
    valid += v.n;
  }
  if (!valid || !Number.isFinite(rawEnergy) || !Number.isFinite(residualEnergy) || rawEnergy < 1e-12) {
    result.reason = "insufficient-data";
    return result;
  }
  result.validationReduction = 1 - residualEnergy / rawEnergy;
  let backgroundRaw = 0, backgroundPrediction = 0, backgroundSamples = 0;
  for (const e of background) {
    const v = visit(e, false);
    backgroundRaw += v.rawEnergy;
    backgroundPrediction += v.predictionEnergy;
    backgroundSamples += v.n;
  }
  result.backgroundChangeRatio = backgroundSamples && backgroundRaw > 1e-12 ? Math.sqrt(backgroundPrediction / backgroundRaw) : null;
  if (result.validationReduction < minimum) {
    result.reason = "failed-validation";
    return result;
  }
  if (result.backgroundChangeRatio === null || !Number.isFinite(result.backgroundChangeRatio) || result.backgroundChangeRatio > backgroundLimit) {
    result.reason = "background-distortion";
    return result;
  }
  result.reason = "accepted";
  result.model = { version: 1, kind: "signed-reference-fir", signalChannel: signal.channelKey, referenceChannels: references.map((r) => r.channelKey), referenceScales: scales, labels: [...options.labels], sampleRateHz: rate, taps, coefficients: Array.from(filter.snapshot()), trainingEpisodes: split, validationEpisodes: validation.length };
  return result;
}
function filterFirArtifacts(signal, references, intervals, model, options) {
  const through = validateSignals(signal, references, options.receivedThroughTimeMs), maximum = options.maximumChangeRatio ?? 0.8, minimum = options.minimumResidualRatio ?? 0.1;
  if (model.version !== 1 || model.kind !== "signed-reference-fir" || model.signalChannel !== signal.channelKey || model.referenceChannels.length !== references.length || model.referenceChannels.some((key, c) => key !== references[c].channelKey) || model.referenceScales.length !== references.length || model.referenceScales.some((s) => !Number.isFinite(s) || s <= 0) || !Number.isFinite(model.sampleRateHz) || model.sampleRateHz < 1 || model.sampleRateHz > Math.min(signal.sampleRateHz, ...references.map((r) => r.sampleRateHz)) || !Number.isFinite(maximum) || maximum <= 0 || maximum > 2 || !Number.isFinite(minimum) || minimum < 0 || minimum > 1) throw Error("Invalid FIR model, rates or removal limits");
  createAdaptiveArtifactFilter({ referenceCount: references.length, taps: model.taps, weights: model.coefficients });
  if (model.coefficients.length !== model.taps * references.length || !Array.isArray(model.labels)) throw Error("Invalid FIR coefficient dimensions");
  const result = filterLabeledArtifacts(signal, intervals, { ...options, method: "interpolate", receivedThroughTimeMs: through }), dt = 1e3 / model.sampleRateHz;
  let work = 0;
  for (const replacement of result.replacements) {
    if (replacement.status !== "estimated") continue;
    const begin = Math.round((replacement.startTimeMs - signal.startTimeMs) * signal.sampleRateHz / 1e3), end = Math.round((replacement.endTimeMs - signal.startTimeMs) * signal.sampleRateHz / 1e3);
    work += (end - begin) * model.coefficients.length;
    if (work > 16e6) throw Error("FIR filtering work budget exceeded");
    let rawEnergy = 0, predictedEnergy = 0, residualEnergy = 0, usable = replacement.labels.every((l) => model.labels.includes(l));
    const residuals = new Float64Array(end - begin);
    for (let i = begin; usable && i < end; i++) {
      const t = signal.startTimeMs + i * 1e3 / signal.sampleRateHz;
      let prediction = 0;
      for (let c = 0; usable && c < references.length; c++) for (let k = 0; k < model.taps; k++) {
        const x = past(references[c], t - k * dt, through) / model.referenceScales[c];
        if (!Number.isFinite(x)) {
          usable = false;
          break;
        }
        prediction += model.coefficients[c * model.taps + k] * x;
      }
      const raw = signal.values[i], residual = raw - prediction;
      if (!Number.isFinite(residual)) usable = false;
      residuals[i - begin] = residual;
      rawEnergy += raw * raw;
      predictedEnergy += prediction * prediction;
      residualEnergy += residual * residual;
    }
    if (!usable || !Number.isFinite(rawEnergy + predictedEnergy + residualEnergy) || rawEnergy < 1e-12 || Math.sqrt(predictedEnergy / rawEnergy) > maximum || Math.sqrt(residualEnergy / rawEnergy) < minimum) {
      result.values.fill(NaN, begin, end);
      result.mask.fill(1, begin, end);
      replacement.status = "masked";
      replacement.reason = usable ? "excessive-removal" : "missing-reference";
      continue;
    }
    result.values.set(residuals, begin);
    replacement.referenceMethod = "signed-fir";
  }
  return result;
}

// src/analysis/signal-pipeline-data.ts
var sampleBudget = 1048576;
function pipelineLabels(recordings, labels, channels) {
  if (!labels.length || labels.length > 16384) throw Error("Supply 1..16384 explicit labels");
  const types = /* @__PURE__ */ new Map();
  return labels.map((a, i) => {
    if (!["event", "artifact", "background"].includes(a.type) || typeof a.label !== "string" || !a.label.trim() || a.label.length > 256)
      throw Error("Invalid label type or name");
    if (types.has(a.label) && types.get(a.label) !== a.type)
      throw Error("One label name cannot have different types");
    types.set(a.label, a.type);
    if (types.size > 256) throw Error("Pipeline class budget exceeded");
    const source = a.recordingId ? recordings.find((r) => r.id === a.recordingId) : recordings.length === 1 ? recordings[0] : void 0;
    if (!source || !Number.isFinite(a.startTimeMs) || !Number.isFinite(a.endTimeMs) || a.endTimeMs <= a.startTimeMs)
      throw Error("Label needs a matching recording and positive finite interval");
    return {
      id: "pipeline-label-" + i,
      recordingId: source.id,
      clockId: source.clockId,
      label: a.label,
      type: a.type,
      background: a.type === "background",
      startTimeMs: a.startTimeMs,
      endTimeMs: a.endTimeMs,
      channelKeys: [...channels],
      origin: "human"
    };
  });
}
function mappedBlock(recording, block) {
  validateBlock(block);
  const map = block.clockId === recording.clockId ? { scale: 1, offsetMs: 0 } : recording.clockMappings?.[block.clockId];
  if (!map || !Number.isFinite(map.scale) || map.scale <= 0 || !Number.isFinite(map.offsetMs))
    throw Error("An explicit valid clock mapping is required");
  return {
    start: block.startTimeMs * map.scale + map.offsetMs,
    rate: block.sampleRateHz / map.scale,
    scale: map.scale,
    offset: map.offsetMs
  };
}
function pipelineSignal(recording, role) {
  const binding = recording.channels[role];
  if (!binding) throw Error("Missing logical role: " + role);
  const parts = recording.streams.filter((b) => b.streamId === binding.streamId && b.channels.some((c) => c.key === binding.key)).map((block) => ({
    block,
    channel: block.channels.find((c) => c.key === binding.key),
    ...mappedBlock(recording, block)
  })).sort((a, b) => a.start - b.start);
  if (!parts.length) throw Error("No received samples for " + role);
  const rate = parts[0].rate, start = parts[0].start, unit = parts[0].channel.unit;
  const identity = (p) => JSON.stringify([
    p.block.source.targetUserId,
    p.block.source.connectionId,
    p.block.source.deviceId,
    p.block.source.transport,
    p.block.clockId
  ]);
  let end = start;
  for (const p of parts) {
    if (p.rate !== rate || p.channel.unit !== unit || identity(p) !== identity(parts[0]))
      throw Error("Native rate, unit or acquisition changed; use a new stream");
    if (p.start < end - 1e-3 * 1e3 / rate || Math.abs((p.start - start) * rate / 1e3 - Math.round((p.start - start) * rate / 1e3)) > 1e-3)
      throw Error("Overlapping or off-grid native samples");
    end = p.start + p.channel.values.length * 1e3 / rate;
  }
  const count = Math.round((end - start) * rate / 1e3);
  if (count < 1 || count > sampleBudget) throw Error("Native window exceeds the sample budget");
  const values = new Float64Array(count).fill(NaN);
  for (const p of parts)
    values.set(p.channel.values, Math.round((p.start - start) * rate / 1e3));
  return {
    recordingId: recording.id,
    clockId: recording.clockId,
    channelKey: role,
    unit,
    startTimeMs: start,
    sampleRateHz: rate,
    values
  };
}
function pipelineWindow(recording, from = -Infinity, through = Infinity, own = false) {
  if (!recording.id || !recording.clockId || !Array.isArray(recording.streams) || recording.streams.length > 16384)
    throw Error("Invalid pipeline recording");
  let total = 0;
  const streams = recording.streams.flatMap((block) => {
    const { start, rate } = mappedBlock(recording, block), n = block.channels[0].values.length;
    const begin = Math.max(0, Math.min(n, Math.ceil((from - start) * rate / 1e3 - 1e-7))), end = Math.max(0, Math.min(n, Math.floor((through - start) * rate / 1e3 + 1e-7) + 1));
    if (end <= begin) return [];
    total += (end - begin) * block.channels.length;
    if (total > sampleBudget) throw Error("Pipeline window sample budget exceeded");
    return [
      {
        ...block,
        source: { ...block.source },
        startTimeMs: block.startTimeMs + begin * 1e3 / block.sampleRateHz,
        channels: block.channels.map((c) => ({
          ...c,
          values: own ? c.values.slice(begin, end) : c.values.subarray(begin, end)
        }))
      }
    ];
  });
  return {
    ...recording,
    channels: structuredClone(recording.channels),
    clockMappings: structuredClone(recording.clockMappings),
    streams
  };
}
function portableDetector(model) {
  return {
    ...structuredClone(model),
    featureMean: Array.from(model.featureMean),
    featureScale: Array.from(model.featureScale),
    classes: model.classes.map((c) => ({
      ...c,
      featureMean: Array.from(c.featureMean),
      prototypes: c.prototypes.map((p) => ({
        count: p.count,
        channels: p.channels.map((a) => Array.from(a))
      }))
    }))
  };
}
function restoreDetector(value2) {
  if (value2.version !== 1 || value2.kind !== "signal-pipeline" || !value2.detector || !Array.isArray(value2.detector.classes) || value2.detector.classes.length < 1 || value2.detector.classes.length > 256)
    throw Error("Invalid prepared signal pipeline");
  let count = 0;
  const vector = (array) => {
    if (!Array.isArray(array) || array.length > sampleBudget || (count += array.length) > 4 * sampleBudget || array.some((x) => !Number.isFinite(x)))
      throw Error("Invalid prepared model vector or size");
    return Float64Array.from(array);
  };
  const m = value2.detector;
  const model = {
    ...structuredClone(m),
    featureMean: vector(m.featureMean),
    featureScale: vector(m.featureScale),
    classes: m.classes.map((c) => ({
      ...c,
      featureMean: vector(c.featureMean),
      prototypes: c.prototypes.map((p) => ({ count: p.count, channels: p.channels.map(vector) }))
    }))
  };
  if (model.version !== 1 || model.featureMean.length !== model.featureScale.length || model.featureScale.some((x) => x <= 0) || model.classes.some(
    (c) => !["event", "artifact", "background"].includes(value2.labelTypes[c.label]) || c.background !== (value2.labelTypes[c.label] === "background") || c.featureMean.length !== model.featureMean.length || !Number.isFinite(c.durationMs) || c.durationMs <= 0 || !c.durationCandidatesMs.length || c.durationCandidatesMs.length > 65 || c.durationCandidatesMs.some((x) => !Number.isFinite(x) || x <= 0) || c.prototypes.length > 16 || c.prototypes.some(
      (p) => !Number.isSafeInteger(p.count) || p.count < 1 || p.channels.length !== model.recipe.channelKeys.length
    )
  ))
    throw Error("Invalid prepared detector dimensions or label types");
  return model;
}

// src/analysis/signal-pipeline-stream.ts
var sourceKey = (b) => JSON.stringify([
  b.source.targetUserId,
  b.source.connectionId,
  b.source.deviceId,
  b.source.transport,
  b.clockId,
  b.sampleRateHz
]);
var headerKey = (r) => JSON.stringify([
  r.id,
  r.clockId,
  Object.entries(r.channels).sort(([a], [b]) => a.localeCompare(b)).map(([role, b]) => [role, b.streamId, b.key]),
  Object.entries(r.clockMappings || {}).sort(([a], [b]) => a.localeCompare(b)).map(([clock, m]) => [clock, m.offsetMs, m.scale])
]);
var firstTime = (r) => r.origin + r.firstIndex * 1e3 / r.block.sampleRateHz;
function createPipelineStream(roles, historyMs) {
  let header, signature = "", rings = /* @__PURE__ */ new Map(), allocated = 0;
  const append = (r, value2) => {
    if (r.count < r.buffer.length) {
      r.buffer[(r.head + r.count++) % r.buffer.length] = value2;
    } else {
      r.buffer[r.head] = value2;
      r.head = (r.head + 1) % r.buffer.length;
      r.firstIndex++;
    }
  };
  return {
    clear() {
      header = void 0;
      signature = "";
      rings.clear();
      allocated = 0;
    },
    push(recording, through = Infinity) {
      if (!Array.isArray(recording.streams) || recording.streams.length > 16384)
        throw Error("Invalid streaming packet budget");
      const key = headerKey(recording);
      if (header && key !== signature)
        throw Error("Stream recording, bindings or clock changed; call resetStream() first");
      const needed = new Set(
        roles.map((role) => {
          const b = recording.channels[role];
          if (!b) throw Error("Missing stream role: " + role);
          return JSON.stringify([b.streamId, b.key]);
        })
      );
      const commands = [];
      const drafts = new Map(rings), next = /* @__PURE__ */ new Map();
      let nextAllocated = allocated;
      for (const block of [...recording.streams].sort((a, b) => a.startTimeMs - b.startTimeMs)) {
        validateBlock(block);
        const mapped = mappedBlock(recording, block), { scale, offset } = mapped;
        for (const channel of block.channels) {
          const id = JSON.stringify([block.streamId, channel.key]);
          if (!needed.has(id)) continue;
          const end = Math.min(
            channel.values.length,
            Math.max(0, Math.floor((through - mapped.start) * mapped.rate / 1e3 + 1e-7) + 1)
          );
          if (!end) continue;
          let ring = drafts.get(id);
          if (!ring) {
            const capacity = Math.ceil(historyMs * mapped.rate / 1e3) + 2;
            if (!Number.isSafeInteger(capacity) || capacity < 1 || (nextAllocated += capacity) > sampleBudget)
              throw Error("Stream capacity exceeds sample budget; reduce history or channels");
            ring = {
              block: { ...block, source: { ...block.source }, channels: [] },
              key: channel.key,
              unit: channel.unit,
              identity: sourceKey(block),
              scale,
              offset,
              buffer: new Float64Array(capacity),
              head: 0,
              count: 0,
              origin: block.startTimeMs,
              firstIndex: 0
            };
            drafts.set(id, ring);
          }
          if (ring.identity !== sourceKey(block) || ring.unit !== channel.unit || ring.scale !== scale || Math.abs(ring.offset - offset) > 1e-6)
            throw Error("Stream rate, unit, clock mapping or acquisition changed; reset first");
          const expected = next.get(id) ?? ring.origin + (ring.firstIndex + ring.count) * 1e3 / block.sampleRateHz, gap = (block.startTimeMs - expected) * block.sampleRateHz / 1e3;
          if (gap < -1e-3 || Math.abs(gap - Math.round(gap)) > 1e-3)
            throw Error("Stream packets overlap, arrive out of order or leave an off-grid gap");
          next.set(id, block.startTimeMs + end * 1e3 / block.sampleRateHz);
          commands.push({
            ring,
            start: block.startTimeMs,
            values: channel.values,
            end,
            sequence: block.sequence
          });
        }
      }
      header ||= {
        ...recording,
        channels: structuredClone(recording.channels),
        clockMappings: structuredClone(recording.clockMappings),
        streams: []
      };
      signature = key;
      rings = drafts;
      allocated = nextAllocated;
      for (const { ring: r, start, values, end, sequence } of commands) {
        const dt = 1e3 / r.block.sampleRateHz, gap = Math.round((start - (r.origin + (r.firstIndex + r.count) * dt)) / dt);
        if (gap >= r.buffer.length || end >= r.buffer.length) {
          r.head = r.count = r.firstIndex = 0;
          r.origin = start + Math.max(0, end - r.buffer.length) * dt;
        } else for (let i = 0; i < gap; i++) append(r, NaN);
        for (let i = Math.max(0, end - r.buffer.length); i < end; i++) append(r, values[i]);
        r.block.sequence = sequence;
      }
      const last = Math.max(
        -Infinity,
        ...[...rings.values()].filter((r) => r.count).map(
          (r) => r.offset + r.scale * (r.origin + (r.firstIndex + r.count - 1) * 1e3 / r.block.sampleRateHz)
        )
      ), cutoff = last - historyMs;
      const streams = [];
      for (const r of rings.values()) {
        const remove = Math.min(
          r.count,
          Math.max(
            0,
            Math.ceil(
              ((cutoff - r.offset) / r.scale - firstTime(r)) * r.block.sampleRateHz / 1e3 - 1e-7
            )
          )
        );
        r.head = (r.head + remove) % r.buffer.length;
        r.firstIndex += remove;
        r.count -= remove;
        if (!r.count) continue;
        const values = Float64Array.from(
          { length: r.count },
          (_, i) => r.buffer[(r.head + i) % r.buffer.length]
        );
        streams.push({
          ...r.block,
          source: { ...r.block.source },
          startTimeMs: firstTime(r),
          channels: [{ key: r.key, unit: r.unit, values }]
        });
      }
      return {
        ...header,
        channels: structuredClone(header.channels),
        clockMappings: structuredClone(header.clockMappings),
        streams
      };
    }
  };
}

// src/analysis/signal-pipeline.ts
function configuration(config) {
  const recipe = config.recipe, cleanup = config.cleanup;
  if (!recipe || !Array.isArray(recipe.channelKeys) || !recipe.channelKeys.length || recipe.channelKeys.length > 32 || new Set(recipe.channelKeys).size !== recipe.channelKeys.length || recipe.channelKeys.some((k) => typeof k !== "string" || !k) || !Number.isFinite(recipe.analysisRateHz) || recipe.analysisRateHz <= 0 || !Number.isFinite(recipe.lowpassHz) || recipe.lowpassHz <= 0 || recipe.lowpassHz > 0.45 * recipe.analysisRateHz)
    throw Error("Supply explicit channel roles, analysis rate and supported passband");
  if (config.historyMs !== void 0 && (!Number.isFinite(config.historyMs) || config.historyMs < 1 || config.historyMs > 864e5))
    throw Error("Invalid pipeline history");
  if (recipe.maxModelSamples !== void 0 && (!Number.isSafeInteger(recipe.maxModelSamples) || recipe.maxModelSamples < 1 || recipe.maxModelSamples > 2 * sampleBudget))
    throw Error("Pipeline model budget must be within 1..2097152 samples");
  if (cleanup && (!cleanup.signalChannel || !["mask", "interpolate", "reference", "fir"].includes(cleanup.method) || cleanup.referenceChannels && (new Set(cleanup.referenceChannels).size !== cleanup.referenceChannels.length || cleanup.referenceChannels.includes(cleanup.signalChannel)) || cleanup.method === "reference" && cleanup.referenceChannels?.length !== 1 || cleanup.method === "fir" && (!cleanup.referenceChannels?.length || cleanup.referenceChannels.length > 8)))
    throw Error("Invalid cleanup method/reference roles");
}
var emptyCalibration = () => ({
  status: "not-configured",
  reason: "tag-only",
  excludedEventOverlaps: 0
});
var overlap = (a, b) => a.recordingId === b.recordingId && a.clockId === b.clockId && a.startTimeMs < b.endTimeMs && a.endTimeMs > b.startTimeMs;
function validatePrepared(state, model) {
  if (!Number.isFinite(state.historyMs) || state.historyMs < Math.max(...model.classes.flatMap((c) => [...c.durationCandidatesMs])) + 1e3 || state.historyMs > 864e5 || !Array.isArray(state.labels) || state.labels.length > 16384 || !state.scan || typeof state.scan !== "object")
    throw Error("Invalid prepared pipeline settings");
  const recipeKey = (r) => JSON.stringify([
    r.channelKeys,
    r.analysisRateHz,
    r.lowpassHz,
    r.detrend,
    r.resamplingEdge,
    r.filters
  ]);
  if (recipeKey(state.fitOptions) !== recipeKey(model.recipe))
    throw Error("Prepared fitting and detector recipes differ");
  const cleanup = state.cleanup;
  if (!cleanup) return;
  if (!cleanup.calibration || !["ready", "unavailable"].includes(cleanup.calibration.status) || typeof cleanup.calibration.reason !== "string" || !Number.isSafeInteger(cleanup.calibration.excludedEventOverlaps) || cleanup.calibration.excludedEventOverlaps < 0 || [cleanup.options.signalChannel, ...cleanup.options.referenceChannels || []].some(
    (k) => typeof cleanup.units[k] !== "string" || !cleanup.units[k]
  ))
    throw Error("Invalid prepared calibration metadata");
  const ref = cleanup.referenceModel, fir = cleanup.firModel;
  if (ref && (cleanup.options.method !== "reference" || ref.version !== 1 || ref.signalChannel !== cleanup.options.signalChannel || ref.referenceChannel !== cleanup.options.referenceChannels?.[0] || !Number.isFinite(ref.gain) || ref.gain <= 0 || !Number.isSafeInteger(ref.calibrationEpisodes) || ref.calibrationEpisodes < 3 || !Number.isFinite(ref.maxLagMs) || ref.maxLagMs < 0 || ref.maxLagMs > 1e4 || !Array.isArray(ref.labels) || ref.labels.some((k) => state.labelTypes[k] !== "artifact")))
    throw Error("Invalid prepared reference weights");
  if (fir && (cleanup.options.method !== "fir" || fir.version !== 1 || fir.kind !== "signed-reference-fir" || fir.signalChannel !== cleanup.options.signalChannel || JSON.stringify(fir.referenceChannels) !== JSON.stringify(cleanup.options.referenceChannels) || !Number.isSafeInteger(fir.taps) || fir.taps < 1 || fir.taps > 64 || !Number.isFinite(fir.sampleRateHz) || fir.sampleRateHz < 1 || fir.sampleRateHz > 250 || fir.referenceScales.length !== fir.referenceChannels.length || fir.referenceScales.some((x) => !Number.isFinite(x) || x <= 0) || fir.coefficients.length !== fir.taps * fir.referenceChannels.length || fir.coefficients.length > 256 || fir.coefficients.some((x) => !Number.isFinite(x)) || fir.labels.some((k) => state.labelTypes[k] !== "artifact")))
    throw Error("Invalid prepared FIR weights");
  if ((ref || fir) && cleanup.calibration.status !== "ready" || cleanup.calibration.status === "ready" && (cleanup.options.method === "reference" && !ref || cleanup.options.method === "fir" && !fir))
    throw Error("Prepared calibration status and coefficients disagree");
}
function createSignalPipeline(options) {
  let prepared, detector;
  let config;
  if ("prepared" in options) {
    detector = restoreDetector(options.prepared);
    prepared = structuredClone(options.prepared);
    config = {
      recipe: prepared.fitOptions,
      scan: prepared.scan,
      cleanup: prepared.cleanup?.options,
      historyMs: prepared.historyMs
    };
  } else config = structuredClone(options);
  configuration(config);
  if (prepared) validatePrepared(prepared, detector);
  let stream, busy2 = false, closed = false;
  const check = () => {
    if (closed) throw Error("Signal pipeline is closed");
  };
  const owned = async (action) => {
    check();
    if (busy2) throw Error("Signal pipeline busy; await the current operation");
    busy2 = true;
    try {
      const result = await action();
      check();
      return result;
    } finally {
      busy2 = false;
    }
  };
  const roles = () => [
    .../* @__PURE__ */ new Set([
      ...config.recipe.channelKeys,
      config.cleanup?.signalChannel || config.recipe.channelKeys[0],
      ...config.cleanup?.referenceChannels || []
    ])
  ];
  function requirePrepared() {
    if (!prepared || !detector) throw Error("Fit labels or load a prepared pipeline first");
    return prepared;
  }
  const throughOf = (r) => Math.max(
    -Infinity,
    ...r.streams.map((b) => {
      const mapping = b.clockId === r.clockId ? { offsetMs: 0, scale: 1 } : r.clockMappings?.[b.clockId];
      if (!mapping) throw Error("Missing clock mapping");
      return mapping.offsetMs + mapping.scale * (b.startTimeMs + (b.channels[0].values.length - 1) * 1e3 / b.sampleRateHz);
    })
  );
  async function process(input, run = {}) {
    const state = requirePrepared(), started = performance.now(), mode = run.mode ?? "tag";
    if (!["tag", "filter"].includes(mode) || run.receivedThroughTimeMs !== void 0 && !Number.isFinite(run.receivedThroughTimeMs))
      throw Error("Invalid pipeline mode or received boundary");
    if (mode === "filter" && !state.cleanup)
      throw Error("Configure a cleanup method before using filter mode");
    const recording = pipelineWindow(input, -Infinity, run.receivedThroughTimeMs ?? Infinity), through = throughOf(recording);
    const result = {
      status: "warming",
      recordingId: recording.id,
      window: null,
      matches: [],
      raw: null,
      output: null,
      cleanup: structuredClone(state.cleanup?.calibration || emptyCalibration()),
      metrics: {
        analysisMs: 0,
        bufferedSamples: recording.streams.reduce(
          (n, b) => n + b.channels.reduce((m, c) => m + c.values.length, 0),
          0
        ),
        scannedWindows: 0,
        invalidWindows: 0,
        usedForTraining: detector.trainingRecordingIds.includes(recording.id),
        usedSuppliedMatches: run.matches !== void 0,
        detection: { available: false, reason: "no-reviewed-truth" },
        waveform: { available: false, reason: "no-clean-reference" }
      }
    };
    if (!recording.streams.length || [
      ...config.recipe.channelKeys,
      state.cleanup?.options.signalChannel || config.recipe.channelKeys[0]
    ].some(
      (key) => !recording.streams.some(
        (b) => b.streamId === recording.channels[key]?.streamId && b.channels.some((c) => c.key === recording.channels[key]?.key)
      )
    )) {
      result.metrics.analysisMs = performance.now() - started;
      return result;
    }
    const raw = pipelineSignal(
      recording,
      state.cleanup?.options.signalChannel || config.recipe.channelKeys[0]
    );
    result.raw = raw;
    result.window = {
      startTimeMs: raw.startTimeMs,
      endTimeMs: raw.startTimeMs + raw.values.length * 1e3 / raw.sampleRateHz
    };
    if (state.cleanup && state.cleanup.units[raw.channelKey] !== raw.unit)
      throw Error("Signal units differ from the prepared cleanup");
    const signals = config.recipe.channelKeys.map(
      (key) => key === raw.channelKey ? raw : pipelineSignal(recording, key)
    );
    const overlapStart = Math.max(...signals.map((s) => s.startTimeMs));
    const overlapEnd = Math.min(
      ...signals.map((s) => s.startTimeMs + s.values.length * 1e3 / s.sampleRateHz)
    );
    if ((overlapEnd - overlapStart) * config.recipe.analysisRateHz / 1e3 >= 8) {
      const scan = run.matches === void 0 ? await scanEventModel(detector, recording, {
        allowConcurrentLabels: true,
        ...state.scan,
        ...run.scan
      }) : void 0;
      if (scan) {
        result.matches = scan.events.map((e) => ({
          ...e,
          type: state.labelTypes[e.label]
        }));
        result.status = scan.score.some(Number.isFinite) ? "ready" : "warming";
        result.metrics.scannedWindows = scan.scannedWindows;
        result.metrics.invalidWindows = scan.invalidWindows;
        if (run.includeScan) result.scan = scan;
      }
    }
    if (run.matches !== void 0) {
      if (!Array.isArray(run.matches) || run.matches.length > 16384)
        throw Error("Invalid supplied match list");
      result.matches = run.matches.map((e) => {
        if (e.recordingId !== recording.id || e.clockId !== recording.clockId || !["event", "artifact"].includes(e.type) || state.labelTypes[e.label] !== e.type || !Number.isFinite(e.startTimeMs) || !Number.isFinite(e.endTimeMs) || e.endTimeMs <= e.startTimeMs || !Number.isFinite(e.score) || e.score < 0 || e.score > 1 || typeof e.modelId !== "string" || !Array.isArray(e.channelKeys) || e.channelKeys.some((k) => !recording.channels[k]))
          throw Error(
            "Supplied match identity, interval or label type differs from the prepared pipeline"
          );
        return structuredClone(e);
      }).filter((e) => e.endTimeMs > raw.startTimeMs && e.startTimeMs <= through);
      result.status = "ready";
    }
    if (run.cleanupMethod !== void 0 && !["mask", "interpolate", "reference", "fir"].includes(run.cleanupMethod))
      throw Error("Invalid cleanup override");
    if (mode === "filter") {
      const cleanup = state.cleanup, labels = Object.keys(state.labelTypes).filter((k) => state.labelTypes[k] === "artifact"), intervals = result.matches.filter((e) => e.type === "artifact");
      const method = run.cleanupMethod ?? cleanup.options.method;
      const referenceLimit = ["reference", "fir"].includes(method) ? Math.max(
        2e3,
        ...detector.classes.filter((c) => labels.includes(c.label)).flatMap((c) => [...c.durationCandidatesMs])
      ) : 2e3;
      const apply = {
        maxInterpolationMs: referenceLimit,
        ...cleanup.options.application,
        labels,
        receivedThroughTimeMs: through
      };
      let references = [], missingReference = false;
      if (method === "reference" && cleanup.referenceModel || method === "fir" && cleanup.firModel)
        for (const key of cleanup.options.referenceChannels || []) {
          const binding = recording.channels[key];
          if (!binding || !recording.streams.some(
            (b) => b.streamId === binding.streamId && b.channels.some((c) => c.key === binding.key)
          )) {
            missingReference = true;
            break;
          }
          const reference = pipelineSignal(recording, key);
          if (reference.unit !== cleanup.units[key])
            throw Error("Reference units differ from the prepared cleanup");
          references.push(reference);
        }
      if (missingReference)
        result.cleanup = { ...result.cleanup, status: "unavailable", reason: "missing-reference" };
      if (!missingReference && method === "reference" && cleanup.referenceModel)
        result.output = filterReferenceArtifacts(
          raw,
          references[0],
          intervals,
          cleanup.referenceModel,
          apply
        );
      else if (!missingReference && method === "fir" && cleanup.firModel)
        result.output = filterFirArtifacts(raw, references, intervals, cleanup.firModel, apply);
      else
        result.output = filterLabeledArtifacts(raw, intervals, {
          ...apply,
          method: method === "interpolate" ? "interpolate" : "mask"
        });
      if (method === "reference" && !cleanup.referenceModel || method === "fir" && !cleanup.firModel)
        result.cleanup = {
          ...result.cleanup,
          status: "unavailable",
          reason: "method-not-prepared"
        };
      if (missingReference)
        for (const r of result.output.replacements) r.reason = "missing-reference";
    }
    if (run.evaluation?.labels !== void 0) {
      const allTruth = run.evaluation.labels.length ? pipelineLabels([recording], run.evaluation.labels, config.recipe.channelKeys).filter(
        (a) => !a.background
      ) : [];
      const truth = allTruth.filter(
        (a) => a.startTimeMs >= overlapStart && a.endTimeMs <= overlapEnd
      );
      const keyed = (a) => ({
        ...a,
        label: JSON.stringify([a.type, a.label])
      });
      result.metrics.detection = {
        available: true,
        evaluatedTruth: truth.length,
        excludedTruth: allTruth.length - truth.length,
        ...evaluateEvents(result.matches.map(keyed), truth.map(keyed))
      };
    }
    const clean = run.evaluation?.clean;
    if (clean) {
      if (clean.recordingId !== raw.recordingId || clean.clockId !== raw.clockId || clean.channelKey !== raw.channelKey || clean.unit !== raw.unit || !Number.isFinite(clean.startTimeMs) || !Number.isFinite(clean.sampleRateHz) || clean.sampleRateHz <= 0 || !Number.isSafeInteger(clean.values.length) || clean.values.length < 1 || clean.values.length > sampleBudget)
        throw Error("Clean evaluation reference identity, units or grid is invalid");
      let n = 0, rawError = 0, outputError = 0;
      for (let i = 0; i < raw.values.length; i++) {
        const t = raw.startTimeMs + i * 1e3 / raw.sampleRateHz, position = (t - clean.startTimeMs) * clean.sampleRateHz / 1e3, j = Math.round(position), target = clean.values[j], y = result.output?.values[i] ?? raw.values[i];
        if (Math.abs(position - j) > 1e-5 || !Number.isFinite(target) || !Number.isFinite(raw.values[i]) || !Number.isFinite(y))
          continue;
        rawError += (raw.values[i] - target) ** 2;
        outputError += (y - target) ** 2;
        n++;
      }
      result.metrics.waveform = {
        available: true,
        pairedSamples: n,
        excludedSamples: raw.values.length - n,
        rawRmse: n ? Math.sqrt(rawError / n) : null,
        outputRmse: result.output && n ? Math.sqrt(outputError / n) : null
      };
    }
    result.metrics.analysisMs = performance.now() - started;
    return result;
  }
  const api = {
    fit(recordings, labels) {
      return owned(() => {
        const sources = Array.isArray(recordings) ? recordings : [recordings];
        if (!sources.length || sources.length > 128) throw Error("Supply 1..128 fit recordings");
        const ownedSources = sources.map((r) => pipelineWindow(r)), channelKeys = [
          .../* @__PURE__ */ new Set([
            ...config.recipe.channelKeys,
            ...config.cleanup ? [config.cleanup.signalChannel] : []
          ])
        ], rows = pipelineLabels(ownedSources, labels, channelKeys);
        if (ownedSources.reduce(
          (n, r) => n + r.streams.reduce(
            (m, b) => m + b.channels.reduce((k, c) => k + c.values.length, 0),
            0
          ),
          0
        ) > 8 * sampleBudget)
          throw Error("Pipeline training sample budget exceeded");
        const model = trainEventModel(ownedSources, rows, config.recipe), next = {
          version: 1,
          kind: "signal-pipeline",
          detector: portableDetector(model),
          fitOptions: structuredClone(config.recipe),
          labelTypes: Object.fromEntries(rows.map((a) => [a.label, a.type])),
          labels: rows.map((a) => ({
            recordingId: a.recordingId,
            startTimeMs: a.startTimeMs,
            endTimeMs: a.endTimeMs,
            label: a.label,
            type: a.type
          })),
          scan: structuredClone(config.scan || {}),
          historyMs: config.historyMs ?? Math.max(
            6e4,
            2e3 + 2 * Math.max(...model.classes.flatMap((c) => [...c.durationCandidatesMs]))
          )
        };
        if (next.historyMs < Math.max(...model.classes.flatMap((c) => [...c.durationCandidatesMs])) + 1e3)
          throw Error("History is too short for the learned event windows and context");
        if (config.cleanup) {
          const options2 = config.cleanup, source = options2.calibrationRecordingId ? ownedSources.find((r) => r.id === options2.calibrationRecordingId) : ownedSources.length === 1 ? ownedSources[0] : void 0;
          if (!source) throw Error("Choose a calibrationRecordingId when fitting multiple sources");
          const signal = pipelineSignal(source, options2.signalChannel), references = (options2.referenceChannels || []).map(
            (key) => pipelineSignal(source, key)
          ), calibration = {
            status: "ready",
            reason: options2.method,
            excludedEventOverlaps: 0
          };
          const genuine = rows.filter((a) => a.type === "event"), isolated = rows.filter(
            (a) => a.type !== "artifact" || !genuine.some((b) => overlap(a, b))
          );
          calibration.excludedEventOverlaps = rows.filter(
            (a) => a.recordingId === source.id && a.type === "artifact" && !isolated.includes(a)
          ).length;
          const artifactLabels = Object.keys(next.labelTypes).filter(
            (k) => next.labelTypes[k] === "artifact"
          ), backgroundLabels = Object.keys(next.labelTypes).filter(
            (k) => next.labelTypes[k] === "background"
          );
          next.cleanup = {
            options: structuredClone(options2),
            units: Object.fromEntries([signal, ...references].map((s) => [s.channelKey, s.unit])),
            calibration
          };
          if (options2.method === "reference") {
            const fit = fitArtifactReferenceModel(signal, references[0], isolated, {
              ...options2.reference,
              labels: artifactLabels
            });
            if (fit) next.cleanup.referenceModel = fit;
            else {
              calibration.status = "unavailable";
              calibration.reason = "insufficient-consistent-isolated-examples";
            }
          }
          if (options2.method === "fir") {
            const { model: fit, ...diagnostics } = fitArtifactFirModel(
              signal,
              references,
              isolated,
              { ...options2.fir, labels: artifactLabels, backgroundLabels }
            );
            calibration.fir = diagnostics;
            calibration.reason = diagnostics.reason;
            if (fit) next.cleanup.firModel = fit;
            else calibration.status = "unavailable";
          }
        }
        validatePrepared(next, model);
        prepared = next;
        detector = model;
        stream = void 0;
        return structuredClone(next.cleanup?.calibration || emptyCalibration());
      });
    },
    process(recording, options2) {
      return owned(() => process(recording, options2));
    },
    push(chunk, options2) {
      return owned(() => {
        const state = requirePrepared();
        if (options2?.receivedThroughTimeMs !== void 0 && !Number.isFinite(options2.receivedThroughTimeMs) || options2?.mode !== void 0 && !["tag", "filter"].includes(options2.mode))
          throw Error("Invalid stream boundary or mode");
        stream ||= createPipelineStream(roles(), state.historyMs);
        return process(stream.push(chunk, options2?.receivedThroughTimeMs), options2);
      });
    },
    async read(source, onResult, options2 = {}) {
      for await (const chunk of source) {
        if (options2.signal?.aborted) break;
        await onResult(await api.push(chunk, options2));
      }
    },
    export() {
      return owned(() => JSON.parse(JSON.stringify(requirePrepared())));
    },
    resetStream() {
      return owned(() => {
        stream?.clear();
      });
    },
    close() {
      closed = true;
      stream?.clear();
      stream = void 0;
      prepared = void 0;
      detector = void 0;
    }
  };
  return api;
}

// src/analysis/webgpu.ts
var eventMatchWgsl = `
struct Parameters { samples: u32, length: u32, channels: u32, windows: u32, rowWidth: u32, activeCount: u32, pad0: u32, pad1: u32 }
@group(0) @binding(0) var<storage, read> source: array<f32>;
@group(0) @binding(1) var<storage, read> present: array<u32>;
@group(0) @binding(2) var<storage, read> pattern: array<f32>;
@group(0) @binding(3) var<uniform> p: Parameters;
@group(0) @binding(4) var<storage, read_write> output: array<f32>;
@group(0) @binding(5) var<storage, read> enabled: array<u32>;
var<workgroup> sums: array<f32, 64>;
var<workgroup> energies: array<f32, 64>;
var<workgroup> dots: array<f32, 64>;
var<workgroup> missing: array<u32, 64>;
fn reduce(lane: u32) {
  var stride = 32u;
  loop {
    if (lane < stride) { sums[lane] += sums[lane + stride]; energies[lane] += energies[lane + stride]; dots[lane] += dots[lane + stride]; missing[lane] += missing[lane + stride]; }
    workgroupBarrier();
    if (stride == 1u) { break; } stride /= 2u;
  }
}
@compute @workgroup_size(64)
fn matchWindow(@builtin(workgroup_id) group: vec3<u32>, @builtin(local_invocation_index) lane: u32) {
  let window = group.x + group.y * p.rowWidth;
  if (window >= p.windows) { return; }
  var score = 0.0; var invalid = 0u;
  for (var channel = 0u; channel < p.channels; channel++) {
    var sum = 0.0;var absent = 0u;
    for (var j = lane; j < p.length; j += 64u) { let pos = channel * p.samples + window + j;sum += source[pos];absent += 1u - present[pos]; }
    sums[lane] = sum;missing[lane] = absent;energies[lane] = 0.0;dots[lane] = 0.0;
    workgroupBarrier();reduce(lane);
    let mean = sums[0] / f32(p.length);let absentTotal = missing[0];
    // Every lane must read the reduced mean before another lane overwrites scratch.
    workgroupBarrier();
    var energy = 0.0;var dot = 0.0;
    for (var j = lane; j < p.length; j += 64u) { let centered = source[channel * p.samples + window + j] - mean;energy += centered * centered;dot += centered * pattern[channel * p.length + j]; }
    energies[lane] = energy;dots[lane] = dot;sums[lane] = 0.0;missing[lane] = 0u;
    workgroupBarrier();reduce(lane);
    if (lane == 0u) { invalid += absentTotal;if (enabled[channel] != 0u && energies[0] > 1e-20) { score += clamp(dots[0] / sqrt(energies[0]), -1.0, 1.0); } }
    workgroupBarrier();
  }
  if (lane == 0u) { if (invalid != 0u || p.activeCount == 0u) { output[window] = -2.0; } else { output[window] = score / f32(p.activeCount); } }
}`;
async function createWebGpuEventMatcher(options = {}) {
  const gpu = globalThis.navigator?.gpu;
  if (!gpu) return null;
  const adapter = await gpu.requestAdapter({ powerPreference: "low-power", ...options });
  if (!adapter) return null;
  const device = await adapter.requestDevice();
  let closed = false;
  const activeBuffers = /* @__PURE__ */ new Set();
  void device.lost.then(() => {
    closed = true;
  });
  let pipeline;
  try {
    pipeline = await device.createComputePipelineAsync({ layout: "auto", compute: { module: device.createShaderModule({ code: eventMatchWgsl }), entryPoint: "matchWindow" } });
  } catch (error) {
    device.destroy();
    throw error;
  }
  return {
    backend: "webgpu-wgsl",
    async match(channels, template) {
      if (closed) throw new Error("WebGPU matcher is closed or its device was lost");
      const n = channels[0]?.length, m = template[0]?.length, c = channels.length;
      if (!n || !m || !c || c > 32 || template.length !== c || channels.some((ch) => ch.length !== n) || template.some((ch) => ch.length !== m)) throw new Error("Invalid GPU matching dimensions");
      if (m > n) return new Float64Array(0);
      if (n * m * c > 2e8 || m > 65536) throw new RangeError("GPU matching work budget exceeded");
      const windows = n - m + 1, source = new Float32Array(n * c), present = new Uint32Array(n * c), pattern = new Float32Array(m * c), enabled = new Uint32Array(c);
      let activeCount = 0;
      for (let ch = 0; ch < c; ch++) {
        const shape = normalizedShape(template[ch]);
        pattern.set(shape, ch * m);
        if (shape.some((x) => x !== 0)) {
          enabled[ch] = 1;
          activeCount++;
        }
        let mean = 0, count = 0;
        for (const x of channels[ch]) if (Number.isFinite(x)) {
          count++;
          mean += (x - mean) / count;
        }
        let scale = 0;
        for (const x of channels[ch]) if (Number.isFinite(x)) scale = Math.max(scale, Math.abs(x - mean));
        scale ||= 1;
        for (let i = 0; i < n; i++) {
          const x = channels[ch][i];
          if (Number.isFinite(x)) {
            source[ch * n + i] = (x - mean) / scale;
            present[ch * n + i] = 1;
          }
        }
      }
      if (!activeCount) return new Float64Array(windows).fill(NaN);
      const own = [];
      const allocate = (bytes2, usage) => {
        if (bytes2 > device.limits.maxStorageBufferBindingSize) throw new RangeError("GPU storage binding limit exceeded");
        const buffer = device.createBuffer({ size: Math.max(4, bytes2), usage });
        own.push(buffer);
        activeBuffers.add(buffer);
        return buffer;
      };
      try {
        const input = allocate(source.byteLength, 128 | 8), mask = allocate(present.byteLength, 128 | 8), example = allocate(pattern.byteLength, 128 | 8), parameters = allocate(32, 64 | 8), output = allocate(windows * 4, 128 | 4), flags = allocate(enabled.byteLength, 128 | 8), readback = allocate(windows * 4, 1 | 8);
        const rowWidth = Math.min(windows, device.limits.maxComputeWorkgroupsPerDimension), rows = Math.ceil(windows / rowWidth);
        if (rows > device.limits.maxComputeWorkgroupsPerDimension) throw new RangeError("GPU dispatch limit exceeded");
        device.queue.writeBuffer(input, 0, source);
        device.queue.writeBuffer(mask, 0, present);
        device.queue.writeBuffer(example, 0, pattern);
        device.queue.writeBuffer(flags, 0, enabled);
        device.queue.writeBuffer(parameters, 0, new Uint32Array([n, m, c, windows, rowWidth, activeCount, 0, 0]));
        const group = device.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries: [input, mask, example, parameters, output, flags].map((buffer, binding) => ({ binding, resource: { buffer } })) });
        const encoder = device.createCommandEncoder(), pass = encoder.beginComputePass();
        pass.setPipeline(pipeline);
        pass.setBindGroup(0, group);
        pass.dispatchWorkgroups(rowWidth, rows);
        pass.end();
        encoder.copyBufferToBuffer(output, 0, readback, 0, windows * 4);
        device.queue.submit([encoder.finish()]);
        await readback.mapAsync(1);
        if (closed) throw new Error("WebGPU matcher closed during readback");
        const result = Float64Array.from(new Float32Array(readback.getMappedRange()), (x) => x < -1.5 ? NaN : Math.max(-1, Math.min(1, x)));
        readback.unmap();
        return result;
      } finally {
        for (const buffer of own) {
          activeBuffers.delete(buffer);
          buffer.destroy();
        }
      }
    },
    close() {
      if (!closed) {
        closed = true;
        for (const b of activeBuffers) b.destroy();
        activeBuffers.clear();
        device.destroy();
      }
    }
  };
}

// src/analysis/onnx.ts
var concat = (...parts) => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
};
function vint(n) {
  const out = [];
  do {
    const b = n % 128;
    n = Math.floor(n / 128);
    out.push(b | (n ? 128 : 0));
  } while (n);
  return Uint8Array.from(out);
}
var num = (key, n) => concat(vint(key * 8), vint(n));
var bytes = (key, data) => concat(vint(key * 8 + 2), vint(data.length), data);
var text = (key, value2) => bytes(key, new TextEncoder().encode(value2));
function tensor(name, dims, values, int64 = false) {
  if (values.length !== dims.reduce((a, b) => a * b, 1)) throw new Error("ONNX tensor dimensions differ");
  const raw = new Uint8Array(values.length * (int64 ? 8 : 4)), view = new DataView(raw.buffer);
  for (let i = 0; i < values.length; i++) {
    if (!Number.isFinite(values[i]) || !int64 && !Number.isFinite(Math.fround(values[i]))) throw new Error("Nonfinite or overflowing ONNX weight");
    if (int64) view.setBigInt64(i * 8, BigInt(values[i]), true);
    else view.setFloat32(i * 4, values[i], true);
  }
  return concat(...dims.map((d) => num(1, d)), num(2, int64 ? 7 : 1), text(8, name), bytes(9, raw));
}
function value(name, dims) {
  const shape = concat(...dims.map((d) => bytes(1, typeof d === "number" ? num(1, d) : text(2, d))));
  return concat(text(1, name), bytes(2, bytes(1, concat(num(1, 1), bytes(2, shape)))));
}
function node(op, input, output, attributes = []) {
  return concat(...input.map((i) => text(1, i)), text(2, output), text(3, output), text(4, op), ...attributes.map((a) => bytes(5, a)));
}
function readEventOnnxMetadata(modelBytes) {
  if (!modelBytes.length || modelBytes.length > 64 * 1024 * 1024) throw new Error("Invalid ONNX file size");
  const decoder = new TextDecoder("utf-8", { fatal: true });
  function fields(data, visit) {
    let at = 0;
    const integer2 = () => {
      let result = 0, factor = 1;
      for (let i = 0; i < 8 && at < data.length; i++) {
        const b = data[at++];
        result += (b & 127) * factor;
        if (!Number.isSafeInteger(result)) throw new Error("Oversized ONNX integer");
        if (!(b & 128)) return result;
        factor *= 128;
      }
      throw new Error("Truncated ONNX integer");
    };
    while (at < data.length) {
      const tag = integer2(), field = Math.floor(tag / 8), wire = tag % 8;
      if (!field) throw new Error("Invalid ONNX field");
      if (wire === 0) {
        integer2();
        continue;
      }
      const length = wire === 2 ? integer2() : wire === 1 ? 8 : wire === 5 ? 4 : -1;
      if (length < 0 || length > data.length - at) throw new Error("Truncated or unsupported ONNX field");
      if (wire === 2) visit(field, data.subarray(at, at + length));
      at += length;
    }
  }
  let json;
  fields(modelBytes, (field, value2) => {
    if (field !== 14) return;
    let key, entry;
    fields(value2, (k, v) => {
      if (k === 1) key = decoder.decode(v);
      if (k === 2) entry = v;
    });
    if (key === "health-codec.events") {
      if (json !== void 0 || !entry || entry.length > 4 * 1024 * 1024) throw new Error("Duplicate or oversized event metadata");
      json = decoder.decode(entry);
    }
  });
  if (json === void 0) throw new Error("ONNX file has no health-codec event metadata");
  const metadata = JSON.parse(json), model = metadata.model;
  if (metadata.version !== 1 || metadata.inputName !== "features" || metadata.outputName !== "scores" || !Array.isArray(metadata.labels) || !metadata.labels.length || metadata.labels.length > 256 || metadata.labels.some((x) => typeof x !== "string" || !x) || new Set(metadata.labels).size !== metadata.labels.length || !Array.isArray(metadata.featureNames) || !model || model.version !== 1 || !Array.isArray(model.classes) || model.classes.length !== metadata.labels.length || !model.recipe || !Array.isArray(model.recipe.channelKeys) || !model.recipe.channelKeys.length || model.recipe.channelKeys.length > 32 || !Array.isArray(model.units) || model.units.length !== model.recipe.channelKeys.length) throw new Error("Invalid embedded event contract");
  const f = model.recipe.channelKeys.length * eventFeatureNames.length;
  if (metadata.featureNames.length !== f || metadata.featureNames.some((name, i) => name !== model.recipe.channelKeys[Math.floor(i / eventFeatureNames.length)] + "." + eventFeatureNames[i % eventFeatureNames.length])) throw new Error("ONNX feature order differs from recipe");
  const vector = (input, positive2 = false) => {
    if (!Array.isArray(input) || input.length !== f || input.some((x) => typeof x !== "number" || !Number.isFinite(x) || positive2 && x <= 0)) throw new Error("Invalid embedded feature vector");
    return Float64Array.from(input);
  };
  model.featureMean = vector(model.featureMean);
  model.featureScale = vector(model.featureScale, true);
  model.classes.forEach((cls, i) => {
    if (cls.label !== metadata.labels[i] || typeof cls.background !== "boolean" || !Number.isFinite(cls.durationMs) || cls.durationMs <= 0 || !Array.isArray(cls.durationCandidatesMs) || !cls.durationCandidatesMs.length || cls.durationCandidatesMs.length > 65 || cls.durationCandidatesMs.some((x) => !Number.isFinite(x) || x <= 0) || !Array.isArray(cls.prototypes) || cls.prototypes.length) throw new Error("Invalid embedded event class");
    cls.featureMean = vector(cls.featureMean);
  });
  return metadata;
}
function exportEventOnnx(model) {
  const f = model.featureScale.length, c = model.classes.length;
  if (!f || !c || model.classes.some((cls) => cls.featureMean.length !== f) || model.featureScale.some((x) => !Number.isFinite(x) || x <= 0)) throw new Error("Invalid feature model");
  const centers = new Float64Array(c * f);
  model.classes.forEach((cls, i) => centers.set(cls.featureMean, i * f));
  const axes = concat(text(1, "axes"), num(20, 7), num(8, 2)), keep = concat(text(1, "keepdims"), num(20, 2), num(3, 0));
  const graph = concat(
    ...[
      node("Unsqueeze", ["features", "axis"], "expanded"),
      node("Sub", ["expanded", "centers"], "difference"),
      node("Div", ["difference", "scale"], "normalized"),
      node("Mul", ["normalized", "normalized"], "squared"),
      node("ReduceMean", ["squared"], "distanceSquared", [axes, keep]),
      node("Sqrt", ["distanceSquared"], "distance"),
      node("Add", ["distance", "one"], "denominator"),
      node("Reciprocal", ["denominator"], "scores")
    ].map((n) => bytes(1, n)),
    text(2, "health-codec-events"),
    ...[tensor("axis", [1], [1], true), tensor("centers", [1, c, f], centers), tensor("scale", [1, 1, f], model.featureScale), tensor("one", [1], [1])].map((t) => bytes(5, t)),
    bytes(11, value("features", ["batch", f])),
    bytes(12, value("scores", ["batch", c]))
  );
  const portable = structuredClone(model);
  portable.classes.forEach((cls) => {
    cls.prototypes = [];
  });
  const metadata = { version: 1, inputName: "features", outputName: "scores", featureNames: model.recipe.channelKeys.flatMap((key) => eventFeatureNames.map((name) => key + "." + name)), labels: model.classes.map((cls) => cls.label), model: portable };
  const json = JSON.stringify(metadata, (_key, value2) => value2 instanceof Float64Array ? [...value2] : value2);
  return { bytes: concat(num(1, 8), text(2, "health-codec"), text(3, "0.1.0"), bytes(7, graph), bytes(8, num(2, 13)), bytes(14, concat(text(1, "health-codec.events"), text(2, json)))), metadata };
}
async function createOnnxEventClassifier(runtime, modelBytes, metadata = readEventOnnxMetadata(modelBytes), options = { executionProviders: ["wasm"] }) {
  if (metadata.version !== 1 || !metadata.labels.length || !metadata.featureNames.length || modelBytes.length > 64 * 1024 * 1024) throw new Error("Invalid ONNX event contract");
  const session2 = await runtime.InferenceSession.create(modelBytes, options);
  let closed = false;
  return {
    labels: [...metadata.labels],
    async predictBatch(features, rows, featureCount) {
      if (closed || !Number.isSafeInteger(rows) || rows < 1 || rows > 4096 || featureCount !== metadata.featureNames.length || features.length !== rows * featureCount || features.some((x) => !Number.isFinite(x))) throw new Error("Invalid ONNX input or closed classifier");
      const input = Float32Array.from(features);
      if (input.some((x) => !Number.isFinite(x))) throw new Error("ONNX input exceeds float32 range");
      const result = await session2.run({ [metadata.inputName]: new runtime.Tensor("float32", input, [rows, featureCount]) });
      if (closed) throw new Error("Classifier closed during inference");
      const output = result[metadata.outputName];
      if (!output || output.dims.length !== 2 || output.dims[0] !== rows || output.dims[1] !== metadata.labels.length) throw new Error("ONNX output shape differs from labels");
      const scores = Float64Array.from(output.data);
      if (scores.some((x) => !Number.isFinite(x) || x < 0 || x > 1)) throw new Error("Invalid ONNX scores");
      return scores;
    },
    async close() {
      if (!closed) {
        closed = true;
        await session2.release();
      }
    }
  };
}

// src/analysis/session.ts
function createEventAnalysisSession() {
  let recordings = /* @__PURE__ */ new Map(), model, closed = false;
  let gpu, classifier;
  async function register(incoming) {
    const next = new Map(recordings);
    for (const recording of incoming) {
      for (const block of recording.streams) validateBlock(block);
      next.set(recording.id, recording);
    }
    if ([...next.values()].reduce((n, r) => n + recordingSampleCount(r), 0) > 8388608) throw new Error("Recording cache is full; start a new analyzer or register smaller recordings");
    recordings = next;
    return { recordingIds: [...recordings.keys()] };
  }
  return {
    async run(command) {
      if (closed) throw new Error("Analyzer closed");
      if (command.kind === "register") return register(command.recordings);
      if (command.kind === "simulate") {
        const simulation = simulateEvents(command.options);
        await register(simulation.recordings);
        return simulation;
      }
      if (command.kind === "load-prepared") {
        const pipeline = createSignalPipeline({ prepared: command.prepared });
        try {
          const state = await pipeline.export();
          await classifier?.close?.();
          classifier = void 0;
          model = restoreDetector(state);
          return { loaded: model.id };
        } finally {
          pipeline.close();
        }
      }
      if (command.kind === "train") {
        const next = trainEventModel([...recordings.values()], command.annotations, command.options);
        await classifier?.close?.();
        classifier = void 0;
        model = next;
        return { id: model.id, annotations: model.annotationCount, trainingRecordingIds: model.trainingRecordingIds, labels: model.classes.map((c) => ({ label: c.label, background: c.background, examples: c.exampleCount, durationMs: c.durationMs, durationsMs: c.durationCandidatesMs, prototypes: c.prototypes.length })), featureCount: model.featureScale.length };
      }
      if (!model) throw new Error("Train on labeled examples first");
      if (command.kind === "model") return model;
      if (command.kind === "export-onnx") return exportEventOnnx(model);
      if (command.kind === "preview") {
        const recording = recordings.get(command.recordingId);
        if (!recording) throw new Error("Recording not registered");
        return alignRecording(recording, { ...model.recipe, channelKeys: command.channelKeys ?? model.recipe.channelKeys });
      }
      const used = /* @__PURE__ */ new Set(), backend = command.backend ?? "auto";
      let gpuError;
      if (!["auto", "cpu", "webgpu", "onnx"].includes(backend)) throw new Error("Unknown compute backend");
      if (backend === "onnx" && !classifier) {
        if (!command.ortModuleUrl) throw new Error("Provide a local ONNX Runtime module URL; no runtime is bundled into the core");
        const runtime = await import(
          /* @vite-ignore */
          command.ortModuleUrl
        );
        runtime.env.wasm.numThreads = 1;
        const portable = exportEventOnnx(model);
        classifier = await createOnnxEventClassifier(runtime, portable.bytes, portable.metadata);
      }
      const matcher = {
        backend,
        async match(channels, template) {
          const work = channels.length * channels[0].length * template[0].length;
          if (backend !== "cpu" && (backend === "webgpu" || work >= 1e6 && template[0].length <= 2048)) {
            try {
              if (gpu === void 0) gpu = await createWebGpuEventMatcher();
              if (gpu) {
                const result = await gpu.match(channels, template);
                used.add("webgpu-wgsl");
                return result;
              }
              if (backend === "webgpu") throw new Error("WebGPU compute is unavailable");
            } catch (error) {
              if (backend === "webgpu") throw error;
              gpu?.close?.();
              gpu = null;
              gpuError = "GPU unavailable; used the CPU reference";
            }
          }
          used.add("cpu-fft");
          return normalizedCorrelation(channels, template);
        }
      };
      const scans = [];
      for (const id of command.recordingIds) {
        const recording = recordings.get(id);
        if (!recording) throw new Error("Recording not registered: " + id);
        scans.push(await scanEventModel(model, recording, { ...command.options, ...backend === "onnx" ? { method: "features" } : {} }, { templateMatcher: matcher, ...backend === "onnx" ? { featureClassifier: classifier } : {} }));
      }
      return { scans, backend: backend === "onnx" ? "onnx-wasm" : command.options?.method === "features" ? "cpu-features" : [...used].join(" + "), gpuError };
    },
    async close() {
      closed = true;
      recordings.clear();
      model = void 0;
      gpu?.close?.();
      await classifier?.close?.();
    }
  };
}

// src/analysis/event-node.mjs
var session = createEventAnalysisSession();
var busy = false;
parentPort.on("message", async ({ id, command }) => {
  if (busy) {
    parentPort.postMessage({ id, error: "Analyzer busy" });
    return;
  }
  busy = true;
  try {
    parentPort.postMessage({ id, result: await session.run(command) });
  } catch (error) {
    parentPort.postMessage({ id, error: error instanceof Error ? error.message : "Analysis failed" });
  } finally {
    busy = false;
  }
});
