// src/integrations/tmsi/types.ts
var TmsiError = class extends Error {
  constructor(code) {
    super(`TMSi LSL: ${code}`);
    this.code = code;
    this.name = "TmsiError";
  }
  code;
};

// src/integrations/tmsi/metadata.ts
import { readLslProfile } from "../bridges/lsl-profile.js";
var tmsiMetrics = ["eeg", "emg", "ecg", "eog"];
function tmsiInteger(n, min, max) {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new TmsiError("capacity");
  return n;
}
function text(v, max = 1024) {
  if (typeof v !== "string" || !v.length || v.length > max || /[\x00-\x1f\x7f]/.test(v))
    throw new TmsiError("metadata");
}
function freeze(v) {
  if (v && typeof v === "object") {
    for (const child of Object.values(v))
      if (child && typeof child === "object") freeze(child);
    Object.freeze(v);
  }
  return v;
}
function validateTmsiConfig(input) {
  if (!input || typeof input !== "object") throw new TmsiError("input");
  text(input.uid);
  text(input.sourceId, 256);
  if (!/^tmsi-\d+$/.test(input.sourceId)) throw new TmsiError("input");
  const out = {}, keys = /* @__PURE__ */ new Set();
  for (const metric of tmsiMetrics) {
    const rows = input[metric];
    if (rows === void 0) continue;
    if (!Array.isArray(rows) || !rows.length || rows.length > 256)
      throw new TmsiError("input");
    out[metric] = Array.from(rows, (c) => {
      if (!c || typeof c !== "object") throw new TmsiError("input");
      text(c.key, 256);
      text(c.label);
      text(c.unit);
      if (keys.has(c.key)) throw new TmsiError("input");
      keys.add(c.key);
      return { key: c.key, label: c.label, unit: c.unit };
    });
  }
  if (!keys.size || keys.size > 256) throw new TmsiError("input");
  return freeze({
    uid: input.uid,
    sourceId: input.sourceId,
    ...out
  });
}
async function readTmsiMetadata(input, config) {
  config = validateTmsiConfig(config);
  const p = await readLslProfile(
    input,
    {
      uid: config.uid,
      sourceId: config.sourceId,
      descFields: [
        "manufacturer",
        "synchronization/offset_mean",
        "synchronization/offset_std"
      ],
      channelFields: ["label", "index", "unit", "type"]
    },
    (code) => new TmsiError(code)
  );
  if (p.desc.manufacturer !== "TMSi") throw new TmsiError("metadata");
  const channels = p.channels.map((r, i) => {
    if (r.index !== String(i) || !["EEG", "STATUS", "COUNTER", "-"].includes(r.type))
      throw new TmsiError("metadata");
    return {
      ...p.descriptor.channels[i],
      label: r.label,
      index: i,
      type: r.type
    };
  });
  for (const metric of tmsiMetrics)
    for (const selected of config[metric] ?? []) {
      const row = channels.find((c) => c.key === selected.key);
      if (!row || row.label !== selected.label || row.unit !== selected.unit || row.type === "STATUS" || row.type === "COUNTER")
        throw new TmsiError("metadata");
    }
  const mean = p.desc["synchronization/offset_mean"], std = p.desc["synchronization/offset_std"];
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(mean.trim()) || !Number.isFinite(Number(mean)) || Number(std) !== 8e-4)
    throw new TmsiError("metadata");
  return freeze({
    profile: "tmsi-python-5.3",
    manufacturer: "TMSi",
    descriptor: p.descriptor,
    channels,
    synchronization: {
      offsetMeanSeconds: Number(mean),
      offsetStdSeconds: 8e-4
    },
    clock: "publisher-chunk-end-local-clock",
    acquisition: "live-or-replay-not-advertised"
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

// src/integrations/tmsi/device.ts
import {
  claimLslProfile,
  snapshotLslBatch
} from "../bridges/lsl-profile.js";
function tmsiLslDevice(input, options) {
  const config = validateTmsiConfig(input), connect = options.connect, maxSamples = tmsiInteger(options.maxSamples ?? 4096, 1, 65536), maxValues = tmsiInteger(options.maxValues ?? 262144, 1, 1048576), maxBytes = tmsiInteger(options.maxRetainedBytes ?? 8388608, 1024, 67108864), states = /* @__PURE__ */ new WeakMap();
  if (typeof connect !== "function") throw new TmsiError("input");
  const read = async (c) => {
    const b = await c.read();
    if (b === null) return null;
    const s = states.get(c);
    if (!s) throw new TmsiError("metadata");
    const batch = snapshotLslBatch(
      b,
      {
        source: s.source,
        descriptor: s.metadata.descriptor,
        sequence: s.sequence,
        maxSamples,
        maxValues,
        maxRetainedBytes: maxBytes
      },
      (code) => new TmsiError(code)
    );
    s.sequence = batch.sequence;
    return { batch, tmsi: s.metadata };
  };
  const routes = {};
  for (const metric of tmsiMetrics)
    if (config[metric])
      routes[metric] = {
        read,
        select: (r, c) => {
          const s = states.get(c);
          return {
            metric,
            source: r.batch.source,
            streamId: r.batch.streamId,
            sequence: r.batch.sequence,
            sampleRateHz: r.batch.sampleRateHz,
            clockId: r.batch.clockId,
            timestamps: r.batch.timestamps,
            channels: s.indices[metric].map((i) => ({
              ...s.metadata.channels[i],
              values: r.batch.channels[i].values
            })),
            tmsi: r.tmsi
          };
        }
      };
  return pullDevice({
    id: "tmsi:python-5.3-lsl",
    transport: "lsl",
    emptyPollMs: options.emptyPollMs,
    maxEmptyPollMs: options.maxEmptyPollMs,
    connect: async (value, signal) => {
      const c = await connect(value, signal);
      claimLslProfile(c, (code) => new TmsiError(code));
      return c;
    },
    validate: async (c) => {
      const ready = await c.ready;
      if (!ready || !Array.isArray(ready.descriptors) || ready.descriptors.length !== 1)
        throw new TmsiError("metadata");
      const metadata = await readTmsiMetadata(
        ready.descriptors[0],
        config
      ), source = createSource(c.source), indices = {};
      for (const metric of tmsiMetrics)
        if (config[metric])
          indices[metric] = config[metric].map(
            (s) => metadata.channels.findIndex((c2) => c2.key === s.key)
          );
      states.set(c, { metadata, source, indices });
    },
    routes
  });
}
export {
  TmsiError,
  readTmsiMetadata,
  tmsiLslDevice,
  validateTmsiConfig
};
