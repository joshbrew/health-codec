// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// ../dynamic-signal-filter/dist/processing/processor.js
function createSource2(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}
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
      const scale = finite(spec.scale, "scale"), offset2 = finite(spec.offset ?? 0, "offset");
      if (!spec.outputUnit?.trim()) throw new TypeError("Affine conversion requires outputUnit");
      return { step: (x) => x * scale + offset2, reset() {
      } };
    }
    case "fir":
      return new FIR(spec.coefficients);
    default:
      return new Biquad(designBiquad(spec.type, spec.frequencyHz, sampleRateHz, spec.q, spec.gainDb));
  }
}
function validateBlock(block, maxSamples = 1048576) {
  createSource2(block.source);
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
      state = { source: createSource2(block.source), sequence: -1, nextTimeMs: 0, signature, channels, transformed, stateSamples };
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

// ../dynamic-signal-filter/dist/processing/filters.js
function finite2(value, name) {
  if (!Number.isFinite(value)) throw new RangeError(`${name} must be finite`);
  return value;
}
function positive2(value, name) {
  if (finite2(value, name) <= 0) throw new RangeError(`${name} must be positive`);
  return value;
}
function integer2(value, low, high, name) {
  if (!Number.isSafeInteger(value) || value < low || value > high) throw new RangeError(`${name} must be an integer in ${low}..${high}`);
  return value;
}

// src/transports/serial/options.ts
function validateSerialOptions(config) {
  createSource(config.source);
  integer2(config.open.baudRate, 1, 1e8, "baudRate");
  integer2(config.open.bufferSize ?? 65536, 1, 16777216, "bufferSize");
  integer2(config.batchSamples ?? 128, 1, 65536, "batchSamples");
  integer2(config.maxInFlight ?? 2, 1, 16, "maxInFlight");
  integer2(config.maxReadBytes ?? 1048576, 1, 16777216, "maxReadBytes");
  if (typeof config.profile !== "string" || !config.profile.trim()) throw new TypeError("Serial profile required");
  if (config.open.dataBits !== void 0 && ![7, 8].includes(config.open.dataBits)) throw new RangeError("Invalid dataBits");
  if (config.open.stopBits !== void 0 && ![1, 2].includes(config.open.stopBits)) throw new RangeError("Invalid stopBits");
  if (config.open.parity !== void 0 && !["none", "even", "odd"].includes(config.open.parity)) throw new RangeError("Invalid parity");
  if (config.open.flowControl !== void 0 && !["none", "hardware"].includes(config.open.flowControl)) throw new RangeError("Invalid flowControl");
}

// ../dynamic-signal-filter/dist/processing/tools.js
function readInt24(view2, offset2, littleEndian = false) {
  const u = littleEndian ? view2.getUint8(offset2) | view2.getUint8(offset2 + 1) << 8 | view2.getUint8(offset2 + 2) << 16 : view2.getUint8(offset2) << 16 | view2.getUint8(offset2 + 1) << 8 | view2.getUint8(offset2 + 2);
  return u & 8388608 ? u - 16777216 : u;
}

// src/transports/serial/profile.ts
var interleavedProfile = {
  create(settings) {
    positive2(settings.sampleRateHz, "sampleRateHz");
    integer2(settings.channels.length, 1, 256, "channels");
    if (typeof settings.littleEndian !== "boolean") throw new TypeError("littleEndian must be explicit");
    const bytes2 = settings.format === "int16" ? 2 : settings.format === "int24" ? 3 : settings.format === "float32" ? 4 : 0;
    if (!bytes2) throw new TypeError("Unsupported raw serial sample format");
    const little = settings.littleEndian, count = settings.channels.length, format = settings.format;
    const channels = settings.channels.map((c) => ({ key: c.key, unit: c.unit }));
    return {
      frameBytes: bytes2 * count,
      sampleRateHz: settings.sampleRateHz,
      channels,
      decodeFrame(view2, offset2, output, index) {
        for (let ch = 0; ch < count; ch++) {
          const at = offset2 + ch * bytes2;
          output[ch][index] = format === "int16" ? view2.getInt16(at, little) : format === "int24" ? readInt24(view2, at, little) : view2.getFloat32(at, little);
        }
      }
    };
  }
};
var serialProfiles = Object.freeze({ interleaved: interleavedProfile });

// src/transports/serial/session.ts
function matchSerialPort(ports, info) {
  const keys = ["usbVendorId", "usbProductId", "bluetoothServiceClassId"];
  const candidates = ports.filter((port2) => {
    const current = port2.getInfo();
    return keys.every((k) => current[k] === info[k]);
  });
  if (candidates.length !== 1) throw new Error(candidates.length ? "Ambiguous serial selection: multiple authorized ports share these identifiers" : "Selected serial port is unavailable in this worker");
  return candidates[0];
}
function createSerialSession(runtime, profiles = serialProfiles) {
  let started = false, stopped = false, reason = "requested";
  let reader, port2;
  let opened2 = false, cancellation;
  const pending = /* @__PURE__ */ new Set();
  let wake;
  const notify = () => {
    wake?.();
    wake = void 0;
  };
  const waitUntil = async (condition) => {
    while (!stopped && !condition()) await new Promise((resolve) => {
      wake = resolve;
    });
  };
  const stop = () => {
    if (stopped) return;
    stopped = true;
    notify();
    if (reader) cancellation = reader.cancel().catch(() => {
    });
  };
  const run = async (config) => {
    try {
      validateSerialOptions(config);
      if (!Object.hasOwn(profiles, config.profile)) throw new Error(`Unknown serial profile: ${config.profile}`);
      const codec = profiles[config.profile].create(config.settings);
      integer2(codec.frameBytes, 1, 1048576, "frameBytes");
      positive2(codec.sampleRateHz, "sampleRateHz");
      integer2(codec.channels.length, 1, 256, "channels");
      const batchSamples = config.batchSamples ?? 128;
      if (batchSamples * codec.channels.length > (config.processing?.maxSamplesPerBlock ?? 1048576)) throw new RangeError("Serial batch exceeds processor sample budget");
      const source = createSource(config.source), processor = new SignalProcessor(config.processing ?? { channels: {} });
      const makeBlock = (values2, sequence2, startTimeMs) => ({ source, streamId: config.profile, sequence: sequence2, sampleRateHz: codec.sampleRateHz, startTimeMs, clockId: `host-estimated:${source.connectionId}`, channels: codec.channels.map((c, i) => ({ ...c, values: values2[i] })) });
      processor.process(makeBlock(codec.channels.map(() => new Float64Array(1)), 0, 0));
      processor.reset();
      const ports = await runtime.getPorts();
      if (stopped) return;
      port2 = matchSerialPort(ports, config.selection);
      if (port2.readable) throw new Error("Serial port is already open");
      await port2.open({ bufferSize: 65536, ...config.open });
      opened2 = true;
      if (stopped) return;
      const stream2 = port2.readable;
      if (!stream2) throw new Error("Serial port has no readable stream");
      const activeReader = stream2.getReader();
      reader = activeReader;
      runtime.post({ type: "ready", source });
      const partial = new Uint8Array(codec.frameBytes);
      let partialCount = 0, filled = 0, sequence = 0, sampleCount = 0;
      let anchor, values = codec.channels.map(() => new Float64Array(batchSamples));
      const emit = async (count) => {
        await waitUntil(() => pending.size < (config.maxInFlight ?? 2));
        if (stopped) return;
        const owned = count === batchSamples ? values : values.map((v) => v.slice(0, count));
        const block = processor.process(makeBlock(owned, sequence, anchor + sampleCount * 1e3 / codec.sampleRateHz), { inPlace: true });
        const id = sequence++;
        pending.add(id);
        sampleCount += count;
        runtime.post({ type: "block", id, block }, [...new Set(block.channels.map((c) => c.values.buffer))]);
        values = codec.channels.map(() => new Float64Array(batchSamples));
        filled = 0;
      };
      while (!stopped) {
        await waitUntil(() => pending.size < (config.maxInFlight ?? 2));
        if (stopped) break;
        const result = await activeReader.read();
        if (stopped) break;
        if (result.done) {
          if (filled) await emit(filled);
          if (partialCount) throw new Error("Serial stream ended with a truncated frame");
          await waitUntil(() => pending.size === 0);
          if (!stopped) reason = "ended";
          break;
        }
        const bytes2 = result.value;
        if (!(bytes2 instanceof Uint8Array) || bytes2.byteLength > (config.maxReadBytes ?? 1048576)) throw new RangeError("Serial read exceeds byte budget or has invalid type");
        let offset2 = 0;
        const view2 = new DataView(bytes2.buffer, bytes2.byteOffset, bytes2.byteLength);
        while (offset2 < bytes2.length && !stopped) {
          if (partialCount || bytes2.length - offset2 < codec.frameBytes) {
            const n = Math.min(codec.frameBytes - partialCount, bytes2.length - offset2);
            partial.set(bytes2.subarray(offset2, offset2 + n), partialCount);
            partialCount += n;
            offset2 += n;
            if (partialCount < codec.frameBytes) continue;
            codec.decodeFrame(new DataView(partial.buffer), 0, values, filled);
            partialCount = 0;
          } else {
            codec.decodeFrame(view2, offset2, values, filled);
            offset2 += codec.frameBytes;
          }
          anchor ??= (runtime.now ?? Date.now)();
          filled++;
          if (filled === batchSamples) await emit(filled);
        }
      }
    } catch (error) {
      if (!stopped) {
        reason = "error";
        const e = error instanceof Error ? error : new Error(String(error));
        runtime.post({ type: "error", error: { name: e.name, message: e.message } });
      }
    } finally {
      stopped = true;
      notify();
      pending.clear();
      try {
        if (cancellation) await cancellation;
        else await reader?.cancel();
      } catch {
      }
      try {
        reader?.releaseLock();
      } catch {
      }
      if (opened2) try {
        await port2?.close();
      } catch (error) {
        runtime.post({ type: "error", error: { name: "Error", message: `Serial port close failed: ${String(error)}` } });
      }
      runtime.post({ type: "closed", reason });
    }
  };
  return {
    handle(message) {
      if (message.type === "start") {
        if (started) {
          runtime.post({ type: "error", error: { name: "Error", message: "Serial session already started" } });
          return;
        }
        started = true;
        void run(structuredClone(message.config));
      } else if (message.type === "ack") {
        if (pending.delete(message.id)) notify();
      } else if (message.type === "close") {
        stop();
        if (!started) {
          started = true;
          runtime.post({ type: "closed", reason: "requested" });
        }
      }
    }
  };
}

// src/workers/serial-simulator.ts
var frames = 500;
var bytes = new Uint8Array(frames * 4);
var view = new DataView(bytes.buffer);
for (let i = 0; i < frames; i++) {
  const t = i / 100;
  view.setInt16(i * 4, Math.round(1e3 + 300 * Math.sin(2 * Math.PI * 1.2 * t) + 40 * Math.sin(2 * Math.PI * 33 * t)), true);
  view.setInt16(i * 4 + 2, Math.round(1200 + 250 * Math.sin(2 * Math.PI * 1.2 * t + 0.2)), true);
}
var opened = false;
var offset = 0;
var chunkIndex = 0;
var stream = new ReadableStream({ pull(controller) {
  if (offset >= bytes.length) {
    controller.close();
    return;
  }
  const n = [1, 7, 19, 2, 31][chunkIndex++ % 5];
  controller.enqueue(bytes.slice(offset, offset + n));
  offset += n;
} }, { highWaterMark: 0 });
var port = {
  getInfo: () => ({ usbVendorId: 65535, usbProductId: 1 }),
  get readable() {
    return opened ? stream : null;
  },
  async open() {
    opened = true;
  },
  async close() {
    opened = false;
  }
};
var session = createSerialSession({ getPorts: async () => [port], now: () => 1e3, post: (message, transfer = []) => globalThis.postMessage(message, { transfer }) });
globalThis.addEventListener("message", (event) => session.handle(event.data));
