// src/integrations/neuroelectrics/lsl/types.ts
var NeuroelectricsLslError = class extends Error {
  constructor(code) {
    super(`Neuroelectrics NIC LSL: ${code}`);
    this.code = code;
    this.name = "NeuroelectricsLslError";
  }
  code;
};

// src/integrations/neuroelectrics/lsl/metadata.ts
import { readLslProfile } from "../bridges/lsl-profile.js";
var neuroelectricsLslProfiles = Object.freeze({
  eeg: Object.freeze({
    type: "EEG",
    format: "float32",
    rate: 500,
    counts: [8, 20, 32]
  }),
  accelerometer: Object.freeze({
    type: "Accelerometer",
    format: "float32",
    rate: 100,
    counts: [3]
  }),
  events: Object.freeze({
    type: "Markers",
    format: "int32",
    rate: 0,
    counts: [1]
  }),
  quality: Object.freeze({
    type: "Quality",
    format: "float32",
    rate: 1,
    counts: [8, 20, 32]
  })
});
function object(v, keys) {
  if (!v || typeof v !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(v)))
    throw new NeuroelectricsLslError("input");
  const out = {};
  for (const k of Reflect.ownKeys(v)) {
    const d = Object.getOwnPropertyDescriptor(v, k);
    if (typeof k !== "string" || !keys.includes(k) || !d.enumerable || !("value" in d))
      throw new NeuroelectricsLslError("input");
    out[k] = d.value;
  }
  return out;
}
function text(v, max = 1024) {
  if (typeof v !== "string" || !v.length || v.length > max || /[\x00-\x1f\x7f]/.test(v))
    throw new NeuroelectricsLslError("input");
  return v;
}
function neLslInteger(v, min, max) {
  if (!Number.isSafeInteger(v) || v < min || v > max) throw new NeuroelectricsLslError("capacity");
  return v;
}
function validateNeuroelectricsLslConfig(input) {
  const v = object(input, [
    "kind",
    "uid",
    "sourceId",
    "channels",
    "unit",
    "axes"
  ]), kind = v.kind;
  if (!Object.hasOwn(neuroelectricsLslProfiles, kind)) throw new NeuroelectricsLslError("input");
  const profile = neuroelectricsLslProfiles[kind];
  if (!Array.isArray(v.channels) || !profile.counts.includes(v.channels.length))
    throw new NeuroelectricsLslError("input");
  const channels = Object.freeze(
    Array.from(v.channels, (input2, i) => {
      const c = object(input2, ["key", "label", "unit"]);
      if (c.key !== `channel:${i}`) throw new NeuroelectricsLslError("input");
      return Object.freeze({
        key: c.key,
        label: text(c.label),
        unit: text(c.unit)
      });
    })
  );
  const unit = text(v.unit, 256);
  if (kind === "eeg" && !["microvolts", "uV", "\xB5V"].includes(unit) || kind === "events" && unit !== "code" || kind === "quality" && unit !== "device-native")
    throw new NeuroelectricsLslError("input");
  let axes;
  if (kind === "accelerometer") {
    const a = object(v.axes, ["x", "y", "z"]), keys = [a.x, a.y, a.z];
    if (new Set(keys).size !== 3 || keys.some((k) => !channels.some((c) => c.key === k)))
      throw new NeuroelectricsLslError("input");
    axes = Object.freeze({ x: a.x, y: a.y, z: a.z });
  } else if (v.axes !== void 0) throw new NeuroelectricsLslError("input");
  return Object.freeze({
    kind,
    uid: text(v.uid),
    sourceId: text(v.sourceId, 4096),
    unit,
    channels,
    ...axes ? { axes } : {}
  });
}
async function readNeuroelectricsLslMetadata(d, input) {
  const config = validateNeuroelectricsLslConfig(input), spec = neuroelectricsLslProfiles[config.kind];
  const p = await readLslProfile(
    d,
    {
      uid: config.uid,
      sourceId: config.sourceId,
      type: spec.type,
      format: spec.format,
      irregular: config.kind === "events",
      metadataRows: "optional",
      channelFields: [],
      optionalChannelFields: ["label", "unit"],
      descFields: []
    },
    (code) => new NeuroelectricsLslError(code)
  );
  if (p.descriptor.sampleRateHz !== spec.rate || p.descriptor.channels.length !== config.channels.length || p.descriptor.channels.some(
    (c, i) => c.key !== config.channels[i].key || c.label !== config.channels[i].label || c.unit !== config.channels[i].unit
  ))
    throw new NeuroelectricsLslError("metadata");
  if (config.kind === "eeg" && p.descriptor.channels.some(
    (c) => c.unit !== "unknown" && !["microvolts", "uV", "\xB5V"].includes(c.unit)
  ))
    throw new NeuroelectricsLslError("metadata");
  if (config.kind === "accelerometer" && p.descriptor.channels.some(
    (c) => c.unit !== "unknown" && c.unit !== config.unit
  ))
    throw new NeuroelectricsLslError("metadata");
  return Object.freeze({
    profile: "nic-historical-lsl",
    kind: config.kind,
    unit: config.unit,
    descriptor: p.descriptor,
    clock: "original-lsl-seconds-not-utc",
    processing: "publisher-processing-not-reversed",
    unitProvenance: "host-selected-nic-profile"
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

// src/integrations/neuroelectrics/lsl/device.ts
import {
  claimLslProfile,
  snapshotLslBatch
} from "../bridges/lsl-profile.js";
function neuroelectricsLslEvents(r) {
  const b = r?.batch, values = b?.channels?.[0]?.values;
  if (!b || r.neuroelectrics?.kind !== "events" || b.channels.length !== 1 || !(values instanceof Int32Array) || !(values.buffer instanceof ArrayBuffer) || !(b.timestamps instanceof Float64Array) || !(b.timestamps.buffer instanceof ArrayBuffer) || values.length !== b.timestamps.length || values.length > 65536 || typeof b.clockId !== "string" || !b.clockId.length)
    throw new NeuroelectricsLslError("format");
  return Array.from(values, (code, i) => {
    if (!Number.isFinite(b.timestamps[i])) throw new NeuroelectricsLslError("format");
    return {
      clock: {
        kind: "device",
        value: b.timestamps[i],
        unit: "s",
        clockId: b.clockId
      },
      code: { system: "neuroelectrics-nic-marker", value: code }
    };
  });
}
function signal(r) {
  const b = r.batch;
  return {
    source: b.source,
    streamId: b.streamId,
    sequence: b.sequence,
    sampleRateHz: b.sampleRateHz,
    clockId: b.clockId,
    timestamps: b.timestamps,
    unit: r.neuroelectrics.unit,
    channels: b.channels,
    neuroelectrics: r.neuroelectrics
  };
}
function neuroelectricsLslSourceDevice(input, options) {
  const config = validateNeuroelectricsLslConfig(input), connect = options.connect, maxSamples = neLslInteger(options.maxSamples ?? 4096, 1, 65536), maxValues = neLslInteger(options.maxValues ?? 262144, 1, 1048576), maxRetainedBytes = neLslInteger(
    options.maxRetainedBytes ?? 8388608,
    1024,
    67108864
  ), states = /* @__PURE__ */ new WeakMap();
  if (typeof connect !== "function") throw new NeuroelectricsLslError("input");
  const read = async (c) => {
    const b = await c.read();
    if (b === null) return null;
    const state = states.get(c);
    if (!state) throw new NeuroelectricsLslError("ownership");
    const expected = {
      source: state.source,
      descriptor: state.metadata.descriptor,
      sequence: state.sequence,
      maxSamples,
      maxValues,
      maxRetainedBytes
    };
    const batch = config.kind === "events" ? snapshotLslBatch(
      b,
      { ...expected, format: "int32" },
      (code) => new NeuroelectricsLslError(code)
    ) : snapshotLslBatch(b, expected, (code) => new NeuroelectricsLslError(code));
    state.sequence = b.sequence;
    return { batch, neuroelectrics: state.metadata };
  };
  let key = config.kind === "quality" ? "profile" : config.kind;
  const select = (r) => {
    if (config.kind === "events")
      return neuroelectricsLslEvents(r);
    const s = signal(r);
    if (config.kind === "accelerometer") {
      const row = (key2) => r.batch.channels.find((c) => c.key === key2).values;
      const { channels, ...rest } = s;
      return {
        ...rest,
        x: row(config.axes.x),
        y: row(config.axes.y),
        z: row(config.axes.z)
      };
    }
    return s;
  };
  const routes = {
    [key]: { read, select }
  };
  return pullDevice({
    id: `neuroelectrics:nic-lsl:${config.kind}`,
    transport: "lsl",
    routes,
    emptyPollMs: options.emptyPollMs,
    maxEmptyPollMs: options.maxEmptyPollMs,
    connect: async (v, signal2) => {
      const c = await connect(v, signal2);
      claimLslProfile(c, (code) => new NeuroelectricsLslError(code));
      return c;
    },
    validate: async (c) => {
      const source = createSource(c.source), ready = await c.ready;
      if (!ready || !Array.isArray(ready.descriptors) || ready.descriptors.length !== 1)
        throw new NeuroelectricsLslError("metadata");
      const metadata = await readNeuroelectricsLslMetadata(
        ready.descriptors[0],
        config
      );
      states.set(c, { source, metadata });
    }
  });
}
export {
  NeuroelectricsLslError,
  neuroelectricsLslEvents,
  neuroelectricsLslSourceDevice,
  readNeuroelectricsLslMetadata,
  validateNeuroelectricsLslConfig
};
