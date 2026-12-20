// src/integrations/tmsi/sdk/types.ts
var tmsiSdkChannelTypes = Object.freeze({
  unknown: 0,
  unipolar: 1,
  bipolar: 2,
  auxiliary: 3,
  sensor: 4,
  status: 5,
  counter: 6,
  impedance: 7,
  cyclingStatus: 8,
  allTypes: 9
});
var TmsiSdkError = class extends Error {
  constructor(code) {
    super(`TMSi SDK: ${code}`);
    this.code = code;
    this.name = "TmsiSdkError";
  }
  code;
};

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/tmsi/sdk/snapshot.ts
function sdkObject(value, keys) {
  if (!value || typeof value !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(value)))
    throw new TmsiSdkError("input");
  const copy = /* @__PURE__ */ Object.create(null);
  for (const key of Reflect.ownKeys(value)) {
    const d = Object.getOwnPropertyDescriptor(value, key);
    if (typeof key !== "string" || !keys.includes(key) || !d.enumerable || !("value" in d) || d.value === void 0)
      throw new TmsiSdkError("input");
    copy[key] = d.value;
  }
  return copy;
}
function sdkInteger(v, min, max) {
  if (typeof v !== "number" || !Number.isSafeInteger(v) || v < min || v > max)
    throw new TmsiSdkError("capacity");
  return v;
}
function numeric(v, min, max) {
  if (typeof v !== "number" || !Number.isFinite(v) || v < min || v > max)
    throw new TmsiSdkError("metadata");
  return v;
}
function text(v) {
  if (typeof v !== "string" || v.length > 256 || /[\x00-\x1f\x7f]/.test(v))
    throw new TmsiSdkError("metadata");
  return v;
}
function sdkArray(v, min, max) {
  if (!Array.isArray(v) || Object.getPrototypeOf(v) !== Array.prototype || v.length < min || v.length > max || Reflect.ownKeys(v).length !== v.length + 1)
    throw new TmsiSdkError("capacity");
  return Array.from({ length: v.length }, (_, i) => {
    const d = Object.getOwnPropertyDescriptor(v, String(i));
    if (!d || !("value" in d)) throw new TmsiSdkError("input");
    return d.value;
  });
}
function sdkSource(v) {
  const s = sdkObject(v, [
    "targetUserId",
    "connectionId",
    "deviceId",
    "transport"
  ]);
  for (const k of ["targetUserId", "connectionId", "deviceId", "transport"])
    if (!text(s[k]).length) throw new TmsiSdkError("ownership");
  return createSource(s);
}
function sdkSameSource(a, b) {
  if (a.targetUserId !== b.targetUserId || a.connectionId !== b.connectionId || a.deviceId !== b.deviceId || a.transport !== b.transport)
    throw new TmsiSdkError("ownership");
}
function sdkLimits(v = {}) {
  const o = sdkObject(v, ["maxSamples", "maxValues", "maxRetainedBytes"]);
  return Object.freeze({
    maxSamples: sdkInteger(o.maxSamples ?? 4096, 1, 65536),
    maxValues: sdkInteger(o.maxValues ?? 262144, 1, 1048576),
    maxRetainedBytes: sdkInteger(o.maxRetainedBytes ?? 8388608, 1024, 67108864)
  });
}
var checkedMetadata = /* @__PURE__ */ new WeakSet();
var typedPrototype = Object.getPrototypeOf(Float64Array.prototype);
var arrayBuffer = Object.getOwnPropertyDescriptor(
  typedPrototype,
  "buffer"
).get;
var arrayLength = Object.getOwnPropertyDescriptor(
  typedPrototype,
  "length"
).get;
var bufferLength = Object.getOwnPropertyDescriptor(
  ArrayBuffer.prototype,
  "byteLength"
).get;
function validateTmsiSdkMetadata(input, expectedSource) {
  if (checkedMetadata.has(input)) {
    if (expectedSource) sdkSameSource(input.source, expectedSource);
    return input;
  }
  const m = sdkObject(input, [
    "profile",
    "source",
    "serialNumber",
    "model",
    "mode",
    "acquisition",
    "sampleSetRateHz",
    "channels"
  ]);
  if (m.profile !== "tmsi-python-5.3.0.0-sample-data" || !["saga", "apex"].includes(m.model) || !["signal", "impedance"].includes(m.mode) || !["live", "stored", "unknown"].includes(m.acquisition))
    throw new TmsiSdkError("metadata");
  const source = sdkSource(m.source);
  if (expectedSource) sdkSameSource(source, expectedSource);
  const serialNumber = sdkInteger(m.serialNumber, 0, 4294967295), rate = m.sampleSetRateHz === null ? null : numeric(m.sampleSetRateHz, Number.MIN_VALUE, 1e6);
  const complex = m.model === "apex" && m.mode === "impedance", seen = /* @__PURE__ */ new Set();
  const channels = sdkArray(m.channels, 1, 256).map((row) => {
    const keys = complex ? ["channelIndex", "name", "realUnit", "imaginaryUnit"] : [
      "channelIndex",
      "name",
      "unit",
      "channelType",
      "format",
      "exponent",
      "channelDivider",
      "impedanceDivider",
      "sampleRateHz",
      "bandwidth",
      "reference"
    ];
    const c = sdkObject(row, keys), channelIndex = sdkInteger(c.channelIndex, 0, 65535);
    if (seen.has(channelIndex)) throw new TmsiSdkError("metadata");
    seen.add(channelIndex);
    const common = { channelIndex, name: text(c.name) };
    if (complex)
      return Object.freeze({
        ...common,
        realUnit: text(c.realUnit),
        imaginaryUnit: text(c.imaginaryUnit)
      });
    return Object.freeze({
      ...common,
      unit: text(c.unit),
      channelType: sdkInteger(c.channelType, 0, 65535),
      format: sdkInteger(c.format, 0, 65535),
      exponent: sdkInteger(c.exponent, -32768, 32767),
      channelDivider: sdkInteger(c.channelDivider, -1, 31),
      impedanceDivider: sdkInteger(c.impedanceDivider, -1, 31),
      sampleRateHz: numeric(c.sampleRateHz, 0, 1e6),
      bandwidth: numeric(c.bandwidth, 0, 4294967295),
      reference: sdkInteger(c.reference, 0, 1)
    });
  });
  if (channels.length * (complex ? 2 : 1) > 256) throw new TmsiSdkError("capacity");
  const value = Object.freeze({
    ...m,
    source,
    serialNumber,
    sampleSetRateHz: rate,
    channels: Object.freeze(channels)
  });
  checkedMetadata.add(value);
  return value;
}
function snapshotTmsiSdkSampleData(input, metadata, limits = {}, previousSequence) {
  const l = sdkLimits(limits), m = validateTmsiSdkMetadata(metadata), v = sdkObject(input, [
    "source",
    "sequence",
    "receivedTimeNs",
    "sampleData"
  ]), source = sdkSource(v.source);
  sdkSameSource(source, m.source);
  const sequence = sdkInteger(v.sequence, 0, Number.MAX_SAFE_INTEGER);
  if (previousSequence !== void 0 && sdkInteger(previousSequence, 0, Number.MAX_SAFE_INTEGER) >= sequence)
    throw new TmsiSdkError("sequence");
  if (typeof v.receivedTimeNs !== "bigint" || v.receivedTimeNs < 0n || v.receivedTimeNs > 18446744073709551615n)
    throw new TmsiSdkError("format");
  const sd = sdkObject(v.sampleData, [
    "num_sample_sets",
    "num_samples_per_sample_set",
    "samples"
  ]), count = sdkInteger(sd.num_sample_sets, 1, l.maxSamples), width = sdkInteger(sd.num_samples_per_sample_set, 1, 256);
  const complex = m.model === "apex" && m.mode === "impedance";
  if (width !== m.channels.length * (complex ? 2 : 1)) throw new TmsiSdkError("format");
  const values = sdkInteger(width * count, 1, l.maxValues), array = sd.samples;
  if (!ArrayBuffer.isView(array) || Object.getPrototypeOf(array) !== Float64Array.prototype)
    throw new TmsiSdkError("format");
  const buffer = arrayBuffer.call(array), length = arrayLength.call(array);
  if (!(buffer instanceof ArrayBuffer) || length !== values)
    throw new TmsiSdkError("format");
  if (bufferLength.call(buffer) > l.maxRetainedBytes || values * 16 > l.maxRetainedBytes)
    throw new TmsiSdkError("capacity");
  const samples = new Float64Array(values);
  Float64Array.prototype.set.call(samples, array);
  const rows = Array.from({ length: width }, () => new Float64Array(count));
  for (let i = 0, offset = 0; i < count; i++)
    for (let j = 0; j < width; j++, offset++) rows[j][i] = samples[offset];
  const impedance = m.mode !== "impedance" ? null : complex ? {
    model: "apex",
    channels: m.channels.map((channel, i) => ({
      channel,
      real: rows[i * 2],
      imaginary: rows[i * 2 + 1]
    }))
  } : {
    model: "saga",
    unit: "device-native",
    channels: m.channels.map(
      (channel, i) => ({ channel, values: rows[i] })
    )
  };
  return {
    source,
    sequence,
    receivedTimeNs: v.receivedTimeNs,
    sampleData: {
      num_sample_sets: count,
      num_samples_per_sample_set: width,
      samples
    },
    metadata: m,
    rows,
    impedance
  };
}

// src/api/types.ts
var healthGetters = {
  lipids: "getLipids",
  force: "getForce",
  torque: "getTorque",
  imaging: "getImaging",
  sleep: "getSleep",
  heartRate: "getHeartRate",
  hrv: "getHrv",
  ppg: "getPpg",
  nirs: "getNirs",
  ecg: "getEcg",
  eeg: "getEeg",
  eog: "getEog",
  gaze: "getGaze",
  pupil: "getPupil",
  video: "getVideo",
  audio: "getAudio",
  emg: "getEmg",
  accelerometer: "getAccelerometer",
  gyroscope: "getGyroscope",
  magnetometer: "getMagnetometer",
  pressure: "getPressure",
  eda: "getEda",
  steps: "getSteps",
  activity: "getActivity",
  nutrition: "getNutrition",
  hydration: "getHydration",
  glucose: "getGlucose",
  weight: "getWeight",
  temperature: "getTemperature",
  oxygenSaturation: "getOxygenSaturation",
  bloodPressure: "getBloodPressure",
  respiration: "getRespiration",
  bodyComposition: "getBodyComposition",
  power: "getPower",
  speed: "getSpeed",
  cadence: "getCadence",
  events: "getEvents",
  profile: "getProfile",
  devices: "getDevices"
};

// src/api/index.ts
function healthReady(session) {
  return { status: "ready", session };
}
function healthReading(data, raw = data, standard) {
  return { data, raw, ...standard === void 0 ? {} : { standard } };
}

// src/api/callback.ts
var LocalDeviceError = class extends Error {
  constructor(code) {
    super(`Local source ${code}`);
    this.code = code;
    this.name = "LocalDeviceError";
  }
  code;
};

// src/api/pull.ts
var bounded = (n, min, max) => {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new RangeError("Invalid pull source limits");
  return n;
};
function pullDevice(options) {
  options = { ...options };
  const firstWait = bounded(options.emptyPollMs ?? 10, 1, 1e3), maxWait = bounded(options.maxEmptyPollMs ?? 250, firstWait, 5e3), maxSkip = bounded(options.maxSkippedReadings ?? 64, 1, 4096);
  if (typeof options.connect !== "function" || options.validate !== void 0 && typeof options.validate !== "function" || options.isDone !== void 0 && typeof options.isDone !== "function")
    throw new TypeError("Invalid pull source");
  const routes = /* @__PURE__ */ new Map();
  for (const [key, value] of Object.entries(options.routes ?? {})) {
    if (!Object.hasOwn(healthGetters, key) || !value || typeof value.read !== "function" || typeof value.select !== "function" || value.raw !== void 0 && typeof value.raw !== "function" || value.readerKey !== void 0 && (typeof value.readerKey !== "string" || !value.readerKey.length || value.readerKey.length > 256 || value.readerKey.includes("\0")))
      throw new TypeError("Invalid pull route");
    routes.set(key, Object.freeze({ ...value }));
  }
  if (!routes.size) throw new TypeError("At least one pull route required");
  let current;
  function close(s, error = new LocalDeviceError("closed")) {
    if (s.closing) return s.closing;
    s.closed = true;
    s.error ??= error;
    s.closePending = true;
    s.closing = Promise.resolve().then(async () => {
      if (s.connection) s.lastClose = await s.connection.close();
    }).finally(() => {
      s.closePending = false;
    });
    s.life.abort();
    return s.closing;
  }
  const fail = (s, error) => {
    void close(
      s,
      error instanceof LocalDeviceError ? error : new LocalDeviceError("source-error")
    ).catch(() => {
    });
  };
  const check = (s) => {
    if (s.closed || s.connection?.closed)
      throw s.error ?? new LocalDeviceError("closed");
  };
  function wait(s, ms) {
    return new Promise((resolve, reject) => {
      const abort = () => {
        clearTimeout(timer);
        s.life.signal.removeEventListener("abort", abort);
        reject(s.error ?? new LocalDeviceError("aborted"));
      };
      const timer = setTimeout(() => {
        s.life.signal.removeEventListener("abort", abort);
        resolve();
      }, ms);
      s.life.signal.addEventListener("abort", abort, { once: true });
      if (s.life.signal.aborted) abort();
    });
  }
  async function* consume(metric, _request, context) {
    const s = current, route = routes.get(metric);
    if (!s || s.connection !== context.session || !route)
      throw new LocalDeviceError("closed");
    check(s);
    const readerKey = route.readerKey ?? "";
    if (s.readers.has(readerKey)) throw new LocalDeviceError("busy");
    if (context.signal.aborted) throw new LocalDeviceError("aborted");
    s.readers.add(readerKey);
    const abort = () => fail(s, new LocalDeviceError("aborted"));
    context.signal.addEventListener("abort", abort, { once: true });
    try {
      let pause = firstWait, skipped = 0;
      for (; ; ) {
        check(s);
        s.pulls++;
        const raw = await route.read(s.connection);
        check(s);
        if (raw === null) {
          s.emptyPulls++;
          await wait(s, pause);
          pause = Math.min(pause * 2, maxWait);
          continue;
        }
        pause = firstWait;
        const end = options.isDone?.(raw);
        if (end !== void 0 && typeof end !== "boolean") {
          void Promise.resolve(end).catch(() => {
          });
          throw new LocalDeviceError("invalid-output");
        }
        const done = end === true;
        const data = route.select(raw, s.connection);
        if (data && typeof data.then === "function")
          throw new LocalDeviceError("invalid-output");
        if (data === void 0) {
          s.ignored++;
          if (done) return;
          if (++skipped > maxSkip) throw new LocalDeviceError("capacity");
          continue;
        }
        skipped = 0;
        s.delivered++;
        yield healthReading(data, route.raw ? route.raw(raw) : raw);
        if (done) return;
      }
    } catch (error) {
      fail(s, error);
      throw error;
    } finally {
      context.signal.removeEventListener("abort", abort);
      s.readers.delete(readerKey);
    }
  }
  const streams = {}, readers = {};
  for (const metric of routes.keys()) {
    streams[metric] = (request, context) => consume(metric, request, context);
    readers[healthGetters[metric]] = async (request, context) => {
      const iterator = consume(metric, request, context);
      try {
        const first = await iterator.next();
        if (first.done) throw new LocalDeviceError("closed");
        return first.value;
      } finally {
        await iterator.return(void 0);
      }
    };
  }
  const api = Object.freeze({
    connection() {
      if (!current?.connection) throw new LocalDeviceError("closed");
      check(current);
      return current.connection;
    },
    stats: () => Object.freeze({
      pulls: current?.pulls ?? 0,
      emptyPulls: current?.emptyPulls ?? 0,
      ignored: current?.ignored ?? 0,
      delivered: current?.delivered ?? 0
    }),
    get lastCloseResult() {
      return current?.lastClose;
    }
  });
  return Object.freeze({
    id: options.id,
    transport: options.transport,
    ...readers,
    streams: Object.freeze(streams),
    api,
    async setup(input, context) {
      if (current && (current.opening || current.closePending || !current.closed))
        throw new LocalDeviceError("busy");
      const s = {
        closed: false,
        readers: /* @__PURE__ */ new Set(),
        opening: true,
        closePending: false,
        life: new AbortController(),
        pulls: 0,
        emptyPulls: 0,
        ignored: 0,
        delivered: 0
      };
      current = s;
      const abort = () => fail(s, new LocalDeviceError("aborted"));
      context.signal.addEventListener("abort", abort, { once: true });
      try {
        if (context.signal.aborted) throw new LocalDeviceError("aborted");
        const result = options.connect(input, s.life.signal);
        s.connection = result && typeof result.then === "function" ? await result : result;
        if (s.closed || context.signal.aborted) {
          s.lastClose = await s.connection.close();
          throw s.error ?? new LocalDeviceError("aborted");
        }
        s.life.signal.addEventListener(
          "abort",
          () => {
            void close(s).catch(() => {
            });
          },
          { once: true }
        );
        await s.connection.ready;
        check(s);
        await options.validate?.(s.connection, input);
        check(s);
        return healthReady(s.connection);
      } catch (error) {
        if (!s.connection && error && typeof error === "object") {
          const receipt = Object.getOwnPropertyDescriptor(error, "closeResult");
          if (receipt && "value" in receipt) s.lastClose = receipt.value;
        }
        await close(s).catch(() => {
        });
        throw error;
      } finally {
        s.opening = false;
        context.signal.removeEventListener("abort", abort);
      }
    },
    async disconnect(context) {
      if (current?.connection === context.session) await close(current);
    }
  });
}

// src/integrations/tmsi/sdk/device.ts
var claimed = /* @__PURE__ */ new WeakSet();
function tmsiSdkSourceDevice(selection, input) {
  const selected = sdkObject(selection, ["eeg", "emg", "ecg", "eog"]), assigned = /* @__PURE__ */ new Set(), s = /* @__PURE__ */ Object.create(null);
  for (const [metric, value] of Object.entries(selected))
    s[metric] = Object.freeze(
      sdkArray(value, 1, 256).map((v) => {
        const id = sdkInteger(v, 0, 65535);
        if (assigned.has(id)) throw new TmsiSdkError("input");
        assigned.add(id);
        return id;
      })
    );
  const o = sdkObject(input, [
    "source",
    "connect",
    "emptyPollMs",
    "maxEmptyPollMs",
    "maxSamples",
    "maxValues",
    "maxRetainedBytes"
  ]), source = sdkSource(o.source), connect = input.connect;
  if (typeof connect !== "function") throw new TmsiSdkError("input");
  const limits = sdkLimits(
    Object.fromEntries(
      Object.entries(o).filter(
        ([k]) => ["maxSamples", "maxValues", "maxRetainedBytes"].includes(k)
      )
    )
  );
  const states = /* @__PURE__ */ new WeakMap();
  const state = (c) => {
    const st = states.get(c);
    if (!st) throw new TmsiSdkError("metadata");
    return st;
  };
  const read = async (c) => {
    const value = await c.read();
    if (value === null) return null;
    const st = state(c), r = snapshotTmsiSdkSampleData(value, st.metadata, limits, st.sequence);
    st.sequence = r.sequence;
    return r;
  };
  const routes = {
    profile: {
      read: async (c) => ({
        profile: state(c).metadata,
        metadata: state(c).metadata
      }),
      select: (r) => "profile" in r ? r.profile : void 0
    }
  };
  for (const metric of ["eeg", "emg", "ecg", "eog"])
    if (s[metric])
      routes[metric] = {
        read,
        select: (r, c) => {
          if ("profile" in r) return void 0;
          const st = state(c), channels = r.metadata.channels;
          return {
            metric,
            source: r.source,
            sequence: r.sequence,
            sampleCount: r.sampleData.num_sample_sets,
            sampleSetRateHz: r.metadata.sampleSetRateHz,
            receivedTimeNs: r.receivedTimeNs,
            clock: "host-monotonic-receipt-no-utc",
            channels: s[metric].map((id) => {
              const i = st.indices.get(id);
              return { ...channels[i], values: r.rows[i] };
            }),
            stateRows: channels.flatMap(
              (channel, i) => [5, 6, 8].includes(channel.channelType) ? [{ ...channel, values: r.rows[i] }] : []
            )
          };
        }
      };
  return pullDevice({
    id: "tmsi:python-5.3.0.0-sdk-source",
    transport: "native",
    emptyPollMs: input.emptyPollMs,
    maxEmptyPollMs: input.maxEmptyPollMs,
    connect: async (setup, signal) => {
      sdkObject(setup, []);
      const c = await connect(signal);
      if (!c || typeof c !== "object" || c.closed || claimed.has(c) || typeof c.read !== "function" || typeof c.close !== "function" || !c.ready || typeof c.ready.then !== "function")
        throw new TmsiSdkError("ownership");
      claimed.add(c);
      return c;
    },
    validate: async (c) => {
      sdkSameSource(sdkSource(c.source), source);
      const ready = sdkObject(await c.ready, ["metadata"]), metadata = validateTmsiSdkMetadata(
        ready.metadata,
        source
      ), indices = new Map(
        metadata.channels.map((channel, i) => [channel.channelIndex, i])
      );
      if (assigned.size) {
        if (metadata.mode !== "signal") throw new TmsiSdkError("metadata");
        for (const id of assigned) {
          const index = indices.get(id);
          if (index === void 0) throw new TmsiSdkError("metadata");
          const channel = metadata.channels[index];
          if (![1, 2, 3, 4].includes(channel.channelType) || channel.sampleRateHz <= 0 || channel.channelDivider < 0)
            throw new TmsiSdkError("metadata");
        }
      }
      states.set(c, { metadata, indices });
    },
    routes
  });
}
export {
  TmsiSdkError,
  snapshotTmsiSdkSampleData,
  tmsiSdkChannelTypes,
  tmsiSdkSourceDevice,
  validateTmsiSdkMetadata
};
