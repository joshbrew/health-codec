// src/integrations/dsi/types.ts
var DsiError = class extends Error {
  constructor(code) {
    super(`Wearable Sensing LSL: ${code}`);
    this.code = code;
    this.name = "DsiError";
  }
  code;
};

// src/integrations/dsi/metadata.ts
import { readLslProfile } from "../bridges/lsl-profile.js";
function dsiInteger(n, min, max) {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new DsiError("capacity");
  return n;
}
function dsiText(v, max = 1024) {
  if (typeof v !== "string" || !v.length || v.length > max || /[\x00-\x1f\x7f]/.test(v))
    throw new DsiError("metadata");
}
function freezeDsi(v) {
  if (v && typeof v === "object") {
    for (const c of Object.values(v))
      if (c && typeof c === "object") freezeDsi(c);
    Object.freeze(v);
  }
  return v;
}
function validateDsiConfig(input) {
  if (!input || typeof input !== "object") throw new DsiError("input");
  dsiText(input.uid, 1024);
  if (!Array.isArray(input.eeg) || !input.eeg.length || input.eeg.length > 256 || input.triggers !== void 0 && (!Array.isArray(input.triggers) || !input.triggers.length || input.triggers.length > 16))
    throw new DsiError("input");
  const keys = /* @__PURE__ */ new Set();
  for (const ch of [...input.eeg, ...input.triggers ?? []]) {
    if (!ch || typeof ch !== "object") throw new DsiError("input");
    dsiText(ch.key, 256);
    dsiText(ch.label, 1024);
    if (keys.has(ch.key)) throw new DsiError("input");
    keys.add(ch.key);
  }
  for (const ch of input.triggers ?? [])
    if (![4, 8].includes(ch.bits) || ch.label !== "TRG")
      throw new DsiError("input");
  return freezeDsi({
    uid: input.uid,
    eeg: input.eeg.map((c) => ({ key: c.key, label: c.label })),
    ...input.triggers ? {
      triggers: input.triggers.map((c) => ({
        key: c.key,
        label: c.label,
        bits: c.bits
      }))
    } : {}
  });
}
async function readDsiMetadata(input, config) {
  config = validateDsiConfig(config);
  const p = await readLslProfile(
    input,
    {
      uid: config.uid,
      descFields: ["manufacturer", "reference/label"],
      channelFields: ["label", "unit", "type"]
    },
    (code) => new DsiError(code)
  );
  if (p.desc.manufacturer !== "WearableSensing") throw new DsiError("metadata");
  const reference = p.desc["reference/label"];
  dsiText(reference, 4096);
  for (const [i, ch] of p.descriptor.channels.entries())
    if (ch.unit !== "microvolts" || p.channels[i].type !== "EEG")
      throw new DsiError("metadata");
  for (const ch of [...config.eeg, ...config.triggers ?? []])
    if (!p.descriptor.channels.some(
      (c) => c.key === ch.key && c.label === ch.label
    ))
      throw new DsiError("metadata");
  return freezeDsi({
    profile: "dsi2lsl-2020",
    manufacturer: "WearableSensing",
    reference,
    descriptor: p.descriptor,
    clock: "publisher-push-time-no-utc",
    processing: "publisher-montage-and-filtering-not-reversed"
  });
}

// src/integrations/dsi/device.ts
import {
  claimLslProfile,
  snapshotLslBatch
} from "../bridges/lsl-profile.js";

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

// src/integrations/dsi/device.ts
function dsiTriggerEvents(reading, input, options = {}) {
  const config = validateDsiConfig(input), maxEvents = dsiInteger(options.maxEvents ?? 4096, 1, 65536), b = reading.batch, events = [];
  if (!b || !Array.isArray(b.channels) || !b.channels.length || b.channels.length > 256 || !(b.timestamps instanceof Float64Array) || !(b.timestamps.buffer instanceof ArrayBuffer) || b.timestamps.length > 65536)
    throw new DsiError("format");
  if (b.streamId !== config.uid) throw new DsiError("ownership");
  for (const selected of config.triggers ?? []) {
    const ch = b.channels.find((c) => c.key === selected.key);
    if (!ch || ch.label !== selected.label || ch.unit !== "microvolts" || !(ch.values instanceof Float32Array) || !(ch.values.buffer instanceof ArrayBuffer) || ch.values.length !== b.timestamps.length)
      throw new DsiError("format");
    for (let i = 0; i < ch.values.length; i++) {
      const value = ch.values[i];
      if (!Number.isInteger(value) || value < 0 || value > 2 ** selected.bits - 1)
        throw new DsiError("format");
      if (!Number.isFinite(b.timestamps[i])) throw new DsiError("format");
      if (value !== 0) {
        if (events.length >= maxEvents) throw new DsiError("capacity");
        events.push({
          clock: {
            kind: "device",
            value: b.timestamps[i],
            unit: "s",
            clockId: b.clockId
          },
          code: { system: "wearable-sensing-dsi-trigger", value },
          channel: ch.key
        });
      }
    }
  }
  return events;
}
function dsiLslDevice(input, options) {
  const config = validateDsiConfig(input), connect = options.connect, maxSamples = dsiInteger(options.maxSamples ?? 4096, 1, 65536), maxValues = dsiInteger(options.maxValues ?? 262144, 1, 1048576), maxEvents = dsiInteger(options.maxEvents ?? 4096, 1, 65536), maxBytes = dsiInteger(options.maxRetainedBytes ?? 8388608, 1024, 67108864), states = /* @__PURE__ */ new WeakMap();
  if (typeof connect !== "function") throw new DsiError("input");
  const read = async (connection) => {
    const b = await connection.read();
    if (b === null) return null;
    const state = states.get(connection);
    if (!state) throw new DsiError("metadata");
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
      (code) => new DsiError(code)
    );
    for (const selected of config.triggers ?? []) {
      const ch = batch.channels.find((c) => c.key === selected.key);
      for (const value of ch.values)
        if (!Number.isInteger(value) || value < 0 || value > 2 ** selected.bits - 1)
          throw new DsiError("format");
    }
    state.sequence = b.sequence;
    return { batch, dsi: state.metadata };
  };
  const select = (r) => ({
    source: r.batch.source,
    streamId: r.batch.streamId,
    sequence: r.batch.sequence,
    sampleRateHz: r.batch.sampleRateHz,
    clockId: r.batch.clockId,
    timestamps: r.batch.timestamps,
    channels: config.eeg.map(
      (c) => r.batch.channels.find((n) => n.key === c.key)
    ),
    dsi: r.dsi
  });
  const routes = {
    eeg: { read, select },
    ...config.triggers ? {
      events: {
        read,
        select: (r) => {
          const events = dsiTriggerEvents(r, config, { maxEvents });
          return events.length ? events : void 0;
        }
      }
    } : {}
  };
  return pullDevice({
    id: "wearable-sensing:dsi2lsl-2020",
    transport: "lsl",
    connect: async (input2, signal) => {
      const connection = await connect(input2, signal);
      claimLslProfile(connection, (code) => new DsiError(code));
      return connection;
    },
    emptyPollMs: options.emptyPollMs,
    maxEmptyPollMs: options.maxEmptyPollMs,
    validate: async (connection) => {
      const ready = await connection.ready;
      if (!ready || !Array.isArray(ready.descriptors) || ready.descriptors.length !== 1)
        throw new DsiError("metadata");
      const source = createSource(connection.source), metadata = await readDsiMetadata(
        ready.descriptors[0],
        config
      );
      states.set(connection, { source, metadata });
    },
    routes
  });
}
export {
  DsiError,
  dsiLslDevice,
  dsiTriggerEvents,
  readDsiMetadata,
  validateDsiConfig
};
