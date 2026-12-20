// src/core/source.ts
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/processing/validation.ts
function finite(value, name) {
  if (!Number.isFinite(value)) throw new RangeError(`${name} must be finite`);
  return value;
}
function positive(value, name) {
  if (finite(value, name) <= 0) throw new RangeError(`${name} must be positive`);
  return value;
}
function integer(value, low, high, name) {
  if (!Number.isSafeInteger(value) || value < low || value > high) throw new RangeError(`${name} must be an integer in ${low}..${high}`);
  return value;
}
function signalText(value, name) {
  if (typeof value !== "string" || !value.trim() || value.length > 1024) throw new TypeError(`Invalid ${name}`);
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

// src/processing/filters.ts
function frequency(value, sampleRateHz) {
  positive(sampleRateHz, "sampleRateHz");
  if (positive(value, "frequencyHz") >= sampleRateHz / 2) throw new RangeError("frequencyHz must be below Nyquist");
  return value;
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
    let value = 0, valid = true;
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
      value += w * x;
    }
    output[i] = valid ? value : NaN;
  }
  return output;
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
export {
  alignRecording,
  annotationWindow,
  recordingSampleCount
};
