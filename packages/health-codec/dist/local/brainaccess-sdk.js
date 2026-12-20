// src/integrations/brainaccess/sdk/types.ts
var brainAccessSdkChannels = Object.freeze({
  sampleNumber: 0,
  electrodeMeasurement: 1,
  electrodeContactP: 513,
  electrodeContact: 1025,
  electrodeContactN: 1537,
  digitalInput: 2049,
  gyroscope: 2497,
  accelerometer: 2561,
  streaming: 2625
});
var BrainAccessSdkError = class extends Error {
  constructor(code) {
    super(`BrainAccess SDK: ${code}`);
    this.code = code;
    this.name = "BrainAccessSdkError";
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

// src/integrations/brainaccess/sdk/snapshot.ts
function sdkObject(value, keys) {
  if (!value || typeof value !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(value)))
    throw new BrainAccessSdkError("input");
  const out = /* @__PURE__ */ Object.create(null);
  for (const key of Reflect.ownKeys(value)) {
    const d = Object.getOwnPropertyDescriptor(value, key);
    if (typeof key !== "string" || !keys.includes(key) || !d.enumerable || !("value" in d) || d.value === void 0)
      throw new BrainAccessSdkError("input");
    out[key] = d.value;
  }
  return out;
}
function sdkInteger(value, min, max) {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < min || value > max)
    throw new BrainAccessSdkError("capacity");
  return value;
}
function sdkArray(value, min, max) {
  if (!Array.isArray(value) || Object.getPrototypeOf(value) !== Array.prototype || value.length < min || value.length > max || Reflect.ownKeys(value).length !== value.length + 1)
    throw new BrainAccessSdkError("capacity");
  const out = [];
  for (let i = 0; i < value.length; i++) {
    const d = Object.getOwnPropertyDescriptor(value, String(i));
    if (!d || !("value" in d)) throw new BrainAccessSdkError("input");
    out.push(d.value);
  }
  return out;
}
function text(value, max = 256) {
  if (typeof value !== "string" || !value.length || value.length > max || /[\x00-\x1f\x7f]/.test(value))
    throw new BrainAccessSdkError("input");
  return value;
}
function sdkSource(value) {
  const s = sdkObject(value, [
    "targetUserId",
    "connectionId",
    "deviceId",
    "transport"
  ]);
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"])
    text(s[key]);
  return createSource(s);
}
function sdkSameSource(a, b) {
  if (["targetUserId", "connectionId", "deviceId", "transport"].some(
    (k) => a[k] !== b[k]
  ))
    throw new BrainAccessSdkError("ownership");
}
function version(value) {
  const v = sdkObject(value, ["major", "minor", "patch"]);
  return Object.freeze({
    major: sdkInteger(v.major, 0, 255),
    minor: sdkInteger(v.minor, 0, 255),
    patch: sdkInteger(v.patch, 0, 255)
  });
}
var metadataKeys = [
  "profile",
  "source",
  "deviceName",
  "sdkVersion",
  "coreVersion",
  "sizeTBits",
  "deviceInfo",
  "features",
  "sampleRateHz",
  "measurementMode",
  "channels"
];
var validatedMetadata = /* @__PURE__ */ new WeakSet();
function word(value, bits) {
  if (typeof value !== "bigint" || value < 0n || value > (1n << BigInt(bits)) - 1n)
    throw new BrainAccessSdkError("format");
  return value;
}
function validateBrainAccessSdkMetadata(input, expectedSource) {
  const v = sdkObject(input, metadataKeys);
  if (v.profile !== "brainaccess-python-3.6.1" || v.sdkVersion !== "3.6.1" || ![32, 64].includes(v.sizeTBits) || ![250, 500, 1e3, 2e3, 4e3, 8e3, 16e3].includes(
    v.sampleRateHz
  ) || !["voltage", "test-signal", "impedance-excitation", "unknown"].includes(
    v.measurementMode
  ))
    throw new BrainAccessSdkError("metadata");
  const source = sdkSource(v.source);
  sdkSameSource(source, sdkSource(expectedSource));
  const d = sdkObject(v.deviceInfo, [
    "model",
    "hardwareVersion",
    "firmwareVersion",
    "serialNumber",
    "samplesPerPacket"
  ]);
  const f = sdkObject(v.features, [
    "accelerometer",
    "gyroscope",
    "bipolar",
    "electrodeCount"
  ]);
  for (const k of ["accelerometer", "gyroscope", "bipolar"])
    if (typeof f[k] !== "boolean") throw new BrainAccessSdkError("metadata");
  const ids = /* @__PURE__ */ new Set();
  const channels = sdkArray(v.channels, 1, 256).map((raw, index) => {
    const c = sdkObject(raw, ["channelId", "index", "dtype", "label"]), channelId = sdkInteger(c.channelId, 0, 65535);
    if (c.index !== index || ids.has(channelId) || !["float32", "uint8", "size_t", "float64"].includes(c.dtype))
      throw new BrainAccessSdkError("metadata");
    ids.add(channelId);
    return Object.freeze({
      channelId,
      index,
      dtype: c.dtype,
      label: text(c.label)
    });
  });
  const metadata = Object.freeze({
    profile: v.profile,
    source,
    deviceName: text(v.deviceName),
    sdkVersion: v.sdkVersion,
    coreVersion: version(v.coreVersion),
    sizeTBits: v.sizeTBits,
    deviceInfo: Object.freeze({
      model: sdkInteger(d.model, 0, 255),
      hardwareVersion: version(d.hardwareVersion),
      firmwareVersion: version(d.firmwareVersion),
      serialNumber: word(d.serialNumber, v.sizeTBits),
      samplesPerPacket: sdkInteger(d.samplesPerPacket, 1, 65536)
    }),
    features: Object.freeze({
      ...f,
      electrodeCount: sdkInteger(f.electrodeCount, 0, 255)
    }),
    sampleRateHz: v.sampleRateHz,
    measurementMode: v.measurementMode,
    channels: Object.freeze(channels)
  });
  validatedMetadata.add(metadata);
  return metadata;
}
function sdkLimits(input) {
  const v = sdkObject(input, ["maxSamples", "maxValues", "maxRetainedBytes"]);
  return {
    maxSamples: sdkInteger(v.maxSamples ?? 4096, 1, 65536),
    maxValues: sdkInteger(v.maxValues ?? 262144, 1, 1048576),
    maxRetainedBytes: sdkInteger(v.maxRetainedBytes ?? 8388608, 1024, 67108864)
  };
}
var types = {
  float32: Float32Array,
  uint8: Uint8Array,
  float64: Float64Array
};
function snapshotBrainAccessSdkChunk(input, metadata, limits = {}, previousSequence) {
  if (!validatedMetadata.has(metadata))
    metadata = validateBrainAccessSdkMetadata(
      metadata,
      sdkSource(sdkObject(metadata, metadataKeys).source)
    );
  if (previousSequence !== void 0)
    sdkInteger(previousSequence, 0, Number.MAX_SAFE_INTEGER);
  const l = sdkLimits(limits), v = sdkObject(input, [
    "source",
    "sequence",
    "sampleCount",
    "receivedTimeNs",
    "rows"
  ]);
  const source = sdkSource(v.source);
  sdkSameSource(source, metadata.source);
  const sequence = sdkInteger(v.sequence, 0, Number.MAX_SAFE_INTEGER), sampleCount = sdkInteger(v.sampleCount, 1, l.maxSamples);
  if (previousSequence !== void 0 && sequence <= previousSequence)
    throw new BrainAccessSdkError("sequence");
  const receivedTimeNs = word(v.receivedTimeNs, 64), rows = sdkArray(v.rows, metadata.channels.length, metadata.channels.length);
  if (rows.length * sampleCount > l.maxValues) throw new BrainAccessSdkError("capacity");
  let inputBytes = 0, outputBytes = 0;
  const buffers = /* @__PURE__ */ new Set();
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i], c = metadata.channels[i], C = c.dtype === "size_t" ? metadata.sizeTBits === 64 ? BigUint64Array : Uint32Array : types[c.dtype];
    if (!ArrayBuffer.isView(row) || Object.getPrototypeOf(row) !== C.prototype || ["buffer", "byteOffset", "byteLength", "length"].some(
      (k) => Object.hasOwn(row, k)
    ))
      throw new BrainAccessSdkError("format");
    const a = row;
    if (!(a.buffer instanceof ArrayBuffer) || Object.getPrototypeOf(a.buffer) !== ArrayBuffer.prototype || Object.hasOwn(a.buffer, "byteLength") || a.length !== sampleCount)
      throw new BrainAccessSdkError("format");
    if (!buffers.has(a.buffer)) {
      buffers.add(a.buffer);
      inputBytes += a.buffer.byteLength;
    }
    outputBytes += a.byteLength;
    if (inputBytes > l.maxRetainedBytes || outputBytes > l.maxRetainedBytes)
      throw new BrainAccessSdkError("capacity");
    const binary = c.channelId >= 513 && c.channelId < 2049 || c.channelId === 2625;
    if (binary) {
      for (const value of a)
        if (value !== 0 && value !== 1 && value !== 0n && value !== 1n)
          throw new BrainAccessSdkError("format");
    }
    if (c.channelId === 0 && c.dtype !== "size_t") throw new BrainAccessSdkError("format");
  }
  return {
    source,
    sequence,
    sampleCount,
    receivedTimeNs,
    rows: rows.map((r) => r.slice()),
    metadata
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

// src/integrations/brainaccess/sdk/device.ts
var claimed = /* @__PURE__ */ new WeakSet();
function brainAccessSdkSourceDevice(selection, input) {
  const s = sdkObject(selection, [
    "eeg",
    "emg",
    "ecg",
    "eog",
    "accelerometer",
    "gyroscope"
  ]);
  for (const k of ["accelerometer", "gyroscope"])
    if (s[k] !== void 0 && s[k] !== true) throw new BrainAccessSdkError("input");
  for (const k of ["eeg", "emg", "ecg", "eog"])
    if (s[k] !== void 0) {
      const a = sdkArray(s[k], 1, 64).map((v) => sdkInteger(v, 1, 512));
      if (new Set(a).size !== a.length) throw new BrainAccessSdkError("input");
      s[k] = Object.freeze(a);
    }
  const o = sdkObject(input, [
    "source",
    "connect",
    "maxSamples",
    "maxValues",
    "maxRetainedBytes",
    "emptyPollMs",
    "maxEmptyPollMs"
  ]), source = sdkSource(o.source), limits = sdkLimits(
    Object.fromEntries(
      ["maxSamples", "maxValues", "maxRetainedBytes"].filter((k) => Object.hasOwn(o, k)).map((k) => [k, o[k]])
    )
  ), connect = input.connect;
  if (typeof connect !== "function") throw new BrainAccessSdkError("input");
  const states = /* @__PURE__ */ new WeakMap();
  const state = (c) => {
    const x = states.get(c);
    if (!x) throw new BrainAccessSdkError("metadata");
    return x;
  };
  const read = async (c) => {
    const r = await c.read();
    if (r === null) return null;
    const st = state(c), value = snapshotBrainAccessSdkChunk(r, st.metadata, limits, st.sequence);
    st.sequence = value.sequence;
    return value;
  };
  const fields = (r) => ({
    source: r.source,
    sequence: r.sequence,
    sampleCount: r.sampleCount,
    sampleRateHz: r.metadata.sampleRateHz,
    receivedTimeNs: r.receivedTimeNs,
    clock: "host-monotonic-receipt-no-utc"
  });
  const routes = {
    profile: {
      read: async (c) => ({
        profile: state(c).metadata,
        metadata: state(c).metadata
      }),
      select: (r) => "profile" in r ? r.profile : void 0
    }
  };
  for (const k of ["eeg", "emg", "ecg", "eog"])
    if (s[k])
      routes[k] = {
        read,
        select: (r, c) => {
          if ("profile" in r) return void 0;
          const index = state(c).indices;
          return {
            ...fields(r),
            measurementMode: r.metadata.measurementMode,
            unit: "microvolt",
            channels: s[k].map((id) => ({
              channelId: id,
              label: r.metadata.channels[index.get(id)].label,
              values: r.rows[index.get(id)]
            })),
            sampleNumbers: index.has(0) ? r.rows[index.get(0)] : null,
            streaming: index.has(2625) ? r.rows[index.get(2625)] : null
          };
        }
      };
  for (const [k, base] of [
    ["accelerometer", 2561],
    ["gyroscope", 2497]
  ])
    if (s[k])
      routes[k] = {
        read,
        select: (r, c) => {
          if ("profile" in r) return void 0;
          const index = state(c).indices;
          return {
            ...fields(r),
            unit: "device-native",
            x: r.rows[index.get(base)],
            y: r.rows[index.get(base + 1)],
            z: r.rows[index.get(base + 2)]
          };
        }
      };
  return pullDevice({
    id: "brainaccess:python-3.6.1-sdk-source",
    transport: "native",
    emptyPollMs: input.emptyPollMs,
    maxEmptyPollMs: input.maxEmptyPollMs,
    connect: async (setup, signal) => {
      if (Object.keys(sdkObject(setup, [])).length) throw new BrainAccessSdkError("ownership");
      const c = await connect(signal);
      if (!c || typeof c !== "object" || c.closed || claimed.has(c) || typeof c.read !== "function" || typeof c.close !== "function" || !c.ready || typeof c.ready.then !== "function")
        throw new BrainAccessSdkError("ownership");
      claimed.add(c);
      return c;
    },
    validate: async (c) => {
      sdkSameSource(sdkSource(c.source), source);
      const ready = sdkObject(await c.ready, ["metadata"]), metadata = validateBrainAccessSdkMetadata(
        ready.metadata,
        source
      ), indices = new Map(metadata.channels.map((c2) => [c2.channelId, c2.index]));
      const floats = (id) => {
        const i = indices.get(id);
        if (i === void 0 || !["float32", "float64"].includes(metadata.channels[i].dtype))
          throw new BrainAccessSdkError("metadata");
      };
      for (const k of ["eeg", "emg", "ecg", "eog"])
        if (s[k]) {
          if (!["voltage", "test-signal"].includes(metadata.measurementMode))
            throw new BrainAccessSdkError("metadata");
          for (const id of s[k]) {
            if (id > metadata.features.electrodeCount) throw new BrainAccessSdkError("metadata");
            floats(id);
          }
        }
      for (const [k, base] of [
        ["accelerometer", 2561],
        ["gyroscope", 2497]
      ])
        if (s[k]) {
          if (!metadata.features[k]) throw new BrainAccessSdkError("metadata");
          for (let i = 0; i < 3; i++) floats(base + i);
        }
      const counter = indices.get(0);
      if (counter !== void 0 && metadata.channels[counter].dtype !== "size_t")
        throw new BrainAccessSdkError("metadata");
      states.set(c, { metadata, indices });
    },
    routes
  });
}
export {
  BrainAccessSdkError,
  brainAccessSdkChannels,
  brainAccessSdkSourceDevice,
  snapshotBrainAccessSdkChunk,
  validateBrainAccessSdkMetadata
};
