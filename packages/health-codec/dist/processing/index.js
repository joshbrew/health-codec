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
function biquadResponse(c, frequencyHz, sampleRateHz) {
  positive(sampleRateHz, "sampleRateHz");
  finite(frequencyHz, "frequencyHz");
  if (frequencyHz < 0 || frequencyHz > sampleRateHz / 2) throw new RangeError("Response frequency outside 0..Nyquist");
  const w = 2 * Math.PI * frequencyHz / sampleRateHz;
  const nr = c.b0 + c.b1 * Math.cos(w) + c.b2 * Math.cos(2 * w), ni = -c.b1 * Math.sin(w) - c.b2 * Math.sin(2 * w);
  const dr = 1 + c.a1 * Math.cos(w) + c.a2 * Math.cos(2 * w), di = -c.a1 * Math.sin(w) - c.a2 * Math.sin(2 * w);
  return { magnitude: Math.hypot(nr, ni) / Math.hypot(dr, di), phaseRadians: Math.atan2(ni, nr) - Math.atan2(di, dr) };
}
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
function designFIRLowpass(cutoffHz, sampleRateHz, taps = 63) {
  frequency(cutoffHz, sampleRateHz);
  integer(taps, 3, 4095, "taps");
  if (!(taps % 2)) throw new RangeError("taps must be odd");
  const fc = cutoffHz / sampleRateHz, mid = (taps - 1) / 2;
  const c = Array.from({ length: taps }, (_, i) => {
    const d = i - mid;
    return (d === 0 ? 2 * fc : Math.sin(2 * Math.PI * fc * d) / (Math.PI * d)) * (0.54 - 0.46 * Math.cos(2 * Math.PI * i / (taps - 1)));
  });
  const sum = c.reduce((a, b) => a + b, 0);
  return c.map((v) => v / sum);
}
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

// src/processing/processor.ts
function stateCost(spec) {
  switch (spec.type) {
    case "median":
      return integer(spec.samples, 1, 101, "samples") * 2;
    case "moving-average":
    case "moving-rms":
      return integer(spec.samples, 1, 65536, "samples");
    case "fir":
      return integer(spec.coefficients.length, 1, 4096, "FIR taps") * 2;
    case "butterworth-lowpass":
    case "butterworth-highpass":
      return integer(spec.order ?? 4, 2, 12, "order");
    case "bandpass-range":
      return integer(spec.order ?? 4, 2, 12, "order") * 2;
    case "mains":
      return integer(spec.harmonics ?? 1, 1, 16, "harmonics") * 2;
    default:
      return 2;
  }
}
var SignalProcessor = class {
  states = /* @__PURE__ */ new Map();
  options;
  constructor(options) {
    integer(options.maxStreams ?? 32, 1, 1024, "maxStreams");
    integer(options.maxSamplesPerBlock ?? 1048576, 1, 16777216, "maxSamplesPerBlock");
    integer(options.maxStateSamples ?? 1048576, 1, 16777216, "maxStateSamples");
    if (options.gapToleranceMs !== void 0 && finite(options.gapToleranceMs, "gapToleranceMs") < 0) throw new RangeError("gapToleranceMs must be nonnegative");
    if (!options.channels || typeof options.channels !== "object") throw new TypeError("channels configuration is required");
    this.options = structuredClone(options);
    for (const [key, specs] of Object.entries(this.options.channels)) {
      signalText(key, "filter channel");
      integer(specs.length, 0, 32, "filter stages");
    }
  }
  get streamCount() {
    return this.states.size;
  }
  reset() {
    this.states.clear();
  }
  release(source, streamId) {
    this.states.delete(this.key(source, streamId));
  }
  key(source, streamId) {
    return JSON.stringify([source.targetUserId, source.connectionId, source.deviceId, source.transport, streamId]);
  }
  process(block, options = {}) {
    validateBlock(block, this.options.maxSamplesPerBlock);
    const key = this.key(block.source, block.streamId), old = this.states.get(key);
    if (old && block.sequence <= old.sequence) throw new RangeError("Sequence must increase; reset/release before replay");
    const signature = JSON.stringify([block.sampleRateHz, block.clockId, block.channels.map((c) => [c.key, c.unit, c.values.constructor.name])]);
    let reason;
    if (!old) reason = "initial";
    else if (signature !== old.signature) reason = "format-change";
    else if (block.sequence !== old.sequence + 1) reason = "sequence-gap";
    else if (Math.abs(block.startTimeMs - old.nextTimeMs) > (this.options.gapToleranceMs ?? 500 / block.sampleRateHz)) reason = "clock-gap";
    let state = old;
    if (reason) {
      if (!old && this.states.size >= (this.options.maxStreams ?? 32)) throw new RangeError("Stream state limit reached; release inactive streams");
      const transformed = [];
      let stateSamples = 0;
      for (const c of block.channels) if (Object.hasOwn(this.options.channels, c.key)) for (const spec of this.options.channels[c.key]) stateSamples += stateCost(spec);
      let totalState = stateSamples;
      for (const [stateKey, existing] of this.states) if (stateKey !== key) totalState += existing.stateSamples;
      if (totalState > (this.options.maxStateSamples ?? 1048576)) throw new RangeError("Filter state memory budget exceeded");
      const channels = block.channels.map((c) => {
        const specs = Object.hasOwn(this.options.channels, c.key) ? this.options.channels[c.key] : [];
        const filters = specs.map((spec) => createFilter(spec, block.sampleRateHz));
        if (filters.length) transformed.push(c.key);
        let unit = c.unit;
        for (const spec of specs) if (spec.type === "affine") unit = spec.outputUnit;
        return { filters, unit };
      });
      state = { source: createSource(block.source), sequence: -1, nextTimeMs: 0, signature, channels, transformed, stateSamples };
    }
    const active = state;
    let invalidSamples = 0, overflowSamples = 0;
    const output = block.channels.map((channel, index) => {
      const values = options.inPlace ? channel.values : channel.values.slice();
      const { filters, unit } = active.channels[index];
      for (let i = 0; i < values.length; i++) {
        let value = values[i];
        if (!Number.isFinite(value)) {
          invalidSamples++;
          values[i] = NaN;
          for (const f of filters) f.reset();
          continue;
        }
        for (const filter of filters) value = filter.step(value);
        values[i] = value;
        if (!Number.isFinite(values[i])) {
          overflowSamples++;
          values[i] = NaN;
          for (const f of filters) f.reset();
        }
      }
      return { key: channel.key, unit, ...channel.label === void 0 ? {} : { label: channel.label }, values };
    });
    active.sequence = block.sequence;
    active.nextTimeMs = block.startTimeMs + output[0].values.length * 1e3 / block.sampleRateHz;
    this.states.set(key, active);
    return { ...block, source: active.source, channels: output, processing: { resetReason: reason, invalidSamples, overflowSamples, transformedChannels: active.transformed.slice() } };
  }
};

// src/processing/presets.ts
var filterPresets = {
  eeg: ({ lowHz = 0.5, highHz = 40, mainsHz } = {}) => [
    { type: "bandpass-range", lowHz, highHz, order: 4 },
    ...mainsHz ? [{ type: "mains", frequencyHz: mainsHz, q: 30 }] : []
  ],
  ppg: ({ lowHz = 0.5, highHz = 8 } = {}) => [{ type: "bandpass-range", lowHz, highHz, order: 2 }],
  emg: ({ lowHz = 20, highHz = 450, mainsHz } = {}) => [
    { type: "bandpass-range", lowHz, highHz, order: 4 },
    ...mainsHz ? [{ type: "mains", frequencyHz: mainsHz, q: 30 }] : []
  ],
  emgEnvelope: ({ windowSamples = 50 } = {}) => [{ type: "moving-rms", samples: windowSamples }],
  accelerometer: ({ cutoffHz = 20 } = {}) => [{ type: "butterworth-lowpass", frequencyHz: cutoffHz, order: 4 }]
};

// src/processing/tools.ts
var SampleRing = class {
  constructor(capacity) {
    this.capacity = capacity;
    integer(capacity, 1, 16777216, "capacity");
    this.buffer = new Float64Array(capacity);
  }
  capacity;
  buffer;
  head = 0;
  count = 0;
  get size() {
    return this.count;
  }
  push(values) {
    integer(values.length, 0, this.capacity, "input length");
    if (values.length > this.capacity - this.count) throw new RangeError("Sample ring full");
    for (let i = 0; i < values.length; i++) this.buffer[(this.head + this.count + i) % this.capacity] = values[i];
    this.count += values.length;
  }
  readInto(output) {
    const n = Math.min(output.length, this.count);
    for (let i = 0; i < n; i++) output[i] = this.buffer[(this.head + i) % this.capacity];
    this.head = (this.head + n) % this.capacity;
    this.count -= n;
    return n;
  }
  reset() {
    this.count = this.head = 0;
  }
};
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
function vectorMagnitude(x, y, z) {
  if (x.length !== y.length || y.length !== z.length) throw new RangeError("Axis lengths differ");
  return Float64Array.from({ length: x.length }, (_, i) => Math.hypot(x[i], y[i], z[i]));
}
function readInt24(view, offset, littleEndian = false) {
  const u = littleEndian ? view.getUint8(offset) | view.getUint8(offset + 1) << 8 | view.getUint8(offset + 2) << 16 : view.getUint8(offset) << 16 | view.getUint8(offset + 1) << 8 | view.getUint8(offset + 2);
  return u & 8388608 ? u - 16777216 : u;
}
var FixedFrameDecoder = class {
  constructor(frameBytes) {
    this.frameBytes = frameBytes;
    integer(frameBytes, 1, 1048576, "frameBytes");
    this.buffer = new Uint8Array(frameBytes);
  }
  frameBytes;
  buffer;
  length = 0;
  push(bytes, emit) {
    let offset = 0;
    while (offset < bytes.length) {
      const n = Math.min(this.frameBytes - this.length, bytes.length - offset);
      this.buffer.set(bytes.subarray(offset, offset + n), this.length);
      this.length += n;
      offset += n;
      if (this.length === this.frameBytes) {
        const frame = this.buffer.slice();
        this.length = 0;
        emit(frame);
      }
    }
  }
  reset() {
    this.length = 0;
  }
};
function sampleTime(startTimeMs, sampleIndex, sampleRateHz) {
  finite(startTimeMs, "startTimeMs");
  integer(sampleIndex, 0, Number.MAX_SAFE_INTEGER, "sampleIndex");
  positive(sampleRateHz, "sampleRateHz");
  return finite(startTimeMs + sampleIndex * 1e3 / sampleRateHz, "sample time");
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
  const overlap = integer(options.overlapSamples ?? size / 2, 0, size - 1, "overlapSamples"), taper = windowCoefficients(size, options.window), bins = size / 2 + 1;
  const density = new Float64Array(bins), energy = taper.reduce((sum, x) => sum + x * x, 0);
  if (!(energy > 0)) throw new RangeError("Window energy is zero");
  let segments = 0, skippedSegments = 0;
  for (let start = 0; start + size <= values.length; start += size - overlap) {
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
function spectralBandPower(spectrum, lowHz, highHz) {
  if (!Number.isFinite(lowHz) || !Number.isFinite(highHz) || lowHz < 0 || highHz <= lowHz || highHz > spectrum.frequenciesHz.at(-1) + 1e-9) throw new RangeError("Invalid spectrum band");
  let total = 0;
  for (let i = 0; i < spectrum.density.length; i++) if (spectrum.frequenciesHz[i] >= lowHz && spectrum.frequenciesHz[i] < highHz) total += spectrum.density[i] * spectrum.binWidthHz;
  return total;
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
function standardize(values) {
  const stats = signalStats(values), sd = Math.sqrt(stats.variance);
  return Float64Array.from(values, (x) => Number.isFinite(x) ? sd > 1e-12 ? (x - stats.mean) / sd : 0 : NaN);
}
function derivative(values, sampleRateHz) {
  positive(sampleRateHz, "sampleRateHz");
  return Float64Array.from(values, (x, i) => i && Number.isFinite(x) && Number.isFinite(values[i - 1]) ? (x - values[i - 1]) * sampleRateHz : NaN);
}
function findPeaks(values, options = {}) {
  const distance = integer(options.minDistanceSamples ?? 1, 1, 1048576, "minDistanceSamples"), radius = integer(options.prominenceRadius ?? 32, 1, 4096, "prominenceRadius");
  const height = options.minHeight ?? -Infinity, prominence = options.minProminence ?? 0;
  if (Number.isNaN(height) || !Number.isFinite(prominence) || prominence < 0) throw new RangeError("Invalid peak threshold");
  const candidates = [];
  for (let i = 1; i < values.length - 1; i++) {
    const value = values[i];
    if (!Number.isFinite(value) || !(value > values[i - 1]) || value < height) continue;
    let end = i;
    while (end + 1 < values.length && values[end + 1] === value) end++;
    if (!(value > values[end + 1])) {
      i = end;
      continue;
    }
    const index = Math.floor((i + end) / 2);
    let left = value, right = value;
    for (let k = i - 1; k >= Math.max(0, i - radius) && Number.isFinite(values[k]); k--) {
      if (values[k] > value) break;
      left = Math.min(left, values[k]);
    }
    for (let k = end + 1; k <= Math.min(values.length - 1, end + radius) && Number.isFinite(values[k]); k++) {
      if (values[k] > value) break;
      right = Math.min(right, values[k]);
    }
    const p = value - Math.max(left, right);
    if (p >= prominence) candidates.push({ index, value, prominence: p });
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
export {
  Biquad,
  FixedFrameDecoder,
  SampleRing,
  SignalProcessor,
  biquadResponse,
  butterworth,
  correlateValid,
  createFilter,
  derivative,
  designBiquad,
  designFIRLowpass,
  detrend,
  fft,
  filterPresets,
  findPeaks,
  finite,
  frequency,
  integer,
  nextPowerOfTwo,
  positive,
  readInt24,
  resampleUniform,
  sampleTime,
  signalStats,
  spectralBandPower,
  standardize,
  validateBlock,
  vectorMagnitude,
  welchSpectrum,
  windowCoefficients
};
