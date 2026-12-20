// src/integrations/brainaccess/types.ts
var BrainAccessError = class extends Error {
  constructor(code) {
    super(`BrainAccess LSL: ${code}`);
    this.code = code;
    this.name = "BrainAccessError";
  }
  code;
};

// src/integrations/brainaccess/metadata.ts
import { readLslProfile } from "../bridges/lsl-profile.js";
function brainAccessInteger(n, min, max) {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new BrainAccessError("capacity");
  return n;
}
function text(v, max = 1024) {
  if (typeof v !== "string" || !v.length || v.length > max || /[\x00-\x1f\x7f]/.test(v))
    throw new BrainAccessError("input");
}
function validateBrainAccessConfig(input) {
  if (!input || typeof input !== "object") throw new BrainAccessError("input");
  text(input.uid);
  text(input.sourceId);
  if (!Array.isArray(input.eeg) || !input.eeg.length || input.eeg.length > 64 || input.accelerometer !== void 0 && typeof input.accelerometer !== "boolean" || input.gyroscope !== void 0 && typeof input.gyroscope !== "boolean" || input.outputMode !== void 0 && !["normal", "test_signal"].includes(input.outputMode) || input.sampleRateHz !== void 0 && ![250, 500].includes(input.sampleRateHz))
    throw new BrainAccessError("input");
  const eeg = Object.freeze(
    Array.from(input.eeg, (label) => {
      text(label, 256);
      return label;
    })
  );
  return Object.freeze({
    uid: input.uid,
    sourceId: input.sourceId,
    eeg,
    ...input.accelerometer === void 0 ? {} : { accelerometer: input.accelerometer },
    ...input.gyroscope === void 0 ? {} : { gyroscope: input.gyroscope },
    ...input.outputMode === void 0 ? {} : { outputMode: input.outputMode },
    ...input.sampleRateHz === void 0 ? {} : { sampleRateHz: input.sampleRateHz }
  });
}
async function readBrainAccessMetadata(input, value) {
  const config = validateBrainAccessConfig(value), p = await readLslProfile(
    input,
    {
      uid: config.uid,
      sourceId: config.sourceId,
      descFields: ["manufacturer", "output_mode"],
      channelFields: ["label", "unit", "type"]
    },
    (code) => new BrainAccessError(code)
  );
  if (p.desc.manufacturer !== "Neurotechnology" || p.desc.output_mode !== (config.outputMode ?? "normal") || ![250, 500].includes(p.descriptor.sampleRateHz) || config.sampleRateHz !== void 0 && config.sampleRateHz !== p.descriptor.sampleRateHz)
    throw new BrainAccessError("metadata");
  const expected = config.eeg.map((label) => ({ label, unit: "microvolt", type: "EEG" }));
  const accelerometerStart = config.accelerometer ? expected.length : void 0;
  if (config.accelerometer)
    for (const axis of ["x", "y", "z"])
      expected.push({ label: "Accel_" + axis, unit: "m/s^2", type: "Accel" });
  const gyroscopeStart = config.gyroscope ? expected.length : void 0;
  if (config.gyroscope)
    for (const axis of ["x", "y", "z"])
      expected.push({
        label: "Gyro_" + axis,
        unit: "deg/s",
        type: "Gyroscope"
      });
  const contactStart = expected.length;
  for (const label of config.eeg)
    expected.push({
      label: "contact_" + label,
      unit: "value",
      type: "contact"
    });
  if (expected.length !== p.channels.length)
    throw new BrainAccessError("metadata");
  const channels = expected.map((e, i) => {
    const row = p.channels[i];
    if (row.label !== e.label || row.unit !== e.unit || row.type !== e.type)
      throw new BrainAccessError("metadata");
    return Object.freeze({ ...e, key: p.descriptor.channels[i].key, index: i });
  });
  return Object.freeze({
    profile: "brainaccess-mobile-1.0-kotlin-2.2",
    manufacturer: "Neurotechnology",
    outputMode: p.desc.output_mode,
    sampleRateHz: p.descriptor.sampleRateHz,
    descriptor: p.descriptor,
    channels: Object.freeze(channels),
    eegCount: config.eeg.length,
    contactStart,
    ...accelerometerStart === void 0 ? {} : { accelerometerStart },
    ...gyroscopeStart === void 0 ? {} : { gyroscopeStart },
    clock: "publisher-push-time-no-utc",
    contactSemantics: "chunk-state-repeated-per-sample",
    gapFill: "not-advertised"
  });
}

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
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

// src/integrations/brainaccess/device.ts
import {
  claimLslProfile,
  snapshotLslBatch
} from "../bridges/lsl-profile.js";
function brainAccessLslDevice(input, options) {
  const config = validateBrainAccessConfig(input), connect = options.connect, maxSamples = brainAccessInteger(options.maxSamples ?? 4096, 1, 65536), maxValues = brainAccessInteger(options.maxValues ?? 262144, 1, 1048576), maxBytes = brainAccessInteger(
    options.maxRetainedBytes ?? 8388608,
    1024,
    67108864
  ), states = /* @__PURE__ */ new WeakMap();
  if (typeof connect !== "function") throw new BrainAccessError("input");
  const read = async (c) => {
    const b = await c.read();
    if (b === null) return null;
    const state = states.get(c);
    if (!state) throw new BrainAccessError("metadata");
    const batch = snapshotLslBatch(
      b,
      {
        source: state.source,
        descriptor: state.metadata.descriptor,
        sequence: state.sequence,
        maxSamples,
        maxValues,
        maxRetainedBytes: maxBytes
      },
      (code) => new BrainAccessError(code)
    );
    for (let row = state.metadata.contactStart; row < batch.channels.length; row++)
      for (const v of batch.channels[row].values)
        if (v !== 0 && v !== 1) throw new BrainAccessError("format");
    state.sequence = batch.sequence;
    return { batch, brainaccess: state.metadata };
  };
  const shared = (r) => ({
    source: r.batch.source,
    streamId: r.batch.streamId,
    sequence: r.batch.sequence,
    sampleRateHz: r.brainaccess.sampleRateHz,
    clockId: r.batch.clockId,
    timestamps: r.batch.timestamps
  });
  const eeg = (r) => ({
    ...shared(r),
    outputMode: r.brainaccess.outputMode,
    channels: config.eeg.map((label, i) => ({
      key: r.batch.channels[i].key,
      label,
      unit: "microvolt",
      values: r.batch.channels[i].values,
      contact: r.batch.channels[r.brainaccess.contactStart + i].values
    })),
    brainaccess: r.brainaccess
  });
  const motion = (r, kind) => {
    const start = kind === "accelerometer" ? r.brainaccess.accelerometerStart : r.brainaccess.gyroscopeStart;
    return {
      ...shared(r),
      kind,
      unit: kind === "accelerometer" ? "m/s^2" : "deg/s",
      x: r.batch.channels[start].values,
      y: r.batch.channels[start + 1].values,
      z: r.batch.channels[start + 2].values
    };
  };
  const routes = {
    eeg: { read, select: eeg },
    ...config.accelerometer ? {
      accelerometer: {
        read,
        select: (r) => motion(r, "accelerometer")
      }
    } : {},
    ...config.gyroscope ? {
      gyroscope: {
        read,
        select: (r) => motion(r, "gyroscope")
      }
    } : {}
  };
  return pullDevice({
    id: "brainaccess:mobile-1.0-kotlin-2.2-lsl",
    transport: "lsl",
    emptyPollMs: options.emptyPollMs,
    maxEmptyPollMs: options.maxEmptyPollMs,
    connect: async (value, signal) => {
      const c = await connect(value, signal);
      claimLslProfile(c, (code) => new BrainAccessError(code));
      return c;
    },
    validate: async (c) => {
      const ready = await c.ready;
      if (!ready || !Array.isArray(ready.descriptors) || ready.descriptors.length !== 1)
        throw new BrainAccessError("metadata");
      const metadata = await readBrainAccessMetadata(
        ready.descriptors[0],
        config
      );
      states.set(c, { source: createSource(c.source), metadata });
    },
    routes
  });
}
export {
  BrainAccessError,
  brainAccessLslDevice,
  readBrainAccessMetadata,
  validateBrainAccessConfig
};
