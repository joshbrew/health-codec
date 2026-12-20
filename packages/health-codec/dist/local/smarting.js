// src/integrations/smarting/lsl/types.ts
var SmartingLslError = class extends Error {
  constructor(code) {
    super(`SMARTING LSL: ${code}`);
    this.code = code;
    this.name = "SmartingLslError";
  }
  code;
};

// src/integrations/smarting/lsl/config.ts
import { readLslProfile } from "../bridges/lsl-profile.js";
function smartingFields(v, keys) {
  if (!v || typeof v !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(v)))
    throw new SmartingLslError("input");
  const out = {};
  for (const k of Reflect.ownKeys(v)) {
    const d = Object.getOwnPropertyDescriptor(v, k);
    if (typeof k !== "string" || !keys.includes(k) || !d.enumerable || !("value" in d))
      throw new SmartingLslError("input");
    out[k] = d.value;
  }
  return out;
}
function smartingText(v, max = 1024) {
  if (typeof v !== "string" || !v.trim() || v.length > max || /[\x00-\x1f\x7f]/.test(v))
    throw new SmartingLslError("input");
  return v;
}
var object = smartingFields;
var text = smartingText;
function smartingInteger(n, min, max) {
  if (!Number.isSafeInteger(n) || n < min || n > max) throw new SmartingLslError("capacity");
  return n;
}
function validateSmartingLslConfig(input) {
  const v = object(input, [
    "uid",
    "sourceId",
    "name",
    "type",
    "sampleRateHz",
    "format",
    "channels",
    "eeg",
    "gyroscope",
    "accelerometer",
    "magnetometer"
  ]);
  if (!["float32", "double64"].includes(v.format) || typeof v.sampleRateHz !== "number" || !Number.isFinite(v.sampleRateHz) || v.sampleRateHz <= 0 || v.sampleRateHz > 1e7 || !Array.isArray(v.channels) || v.channels.length < 1 || v.channels.length > 256)
    throw new SmartingLslError("input");
  const channels = Object.freeze(
    Array.from(v.channels, (row, i) => {
      const c = object(row, ["key", "label", "unit"]);
      if (c.key !== `channel:${i}`) throw new SmartingLslError("input");
      return Object.freeze({
        key: c.key,
        label: text(c.label),
        unit: text(c.unit)
      });
    })
  );
  const assigned = /* @__PURE__ */ new Set();
  const selected = (key, unit) => {
    const k = text(key, 256), c = channels.find((c2) => c2.key === k);
    if (!c || assigned.has(k) || c.unit !== "unknown" && c.unit !== unit)
      throw new SmartingLslError("input");
    assigned.add(k);
    return k;
  };
  const selections = {};
  if (v.eeg !== void 0) {
    const s = object(v.eeg, ["rows", "unit"]), unit = text(s.unit);
    if (!Array.isArray(s.rows) || !s.rows.length || s.rows.length > channels.length)
      throw new SmartingLslError("input");
    const rows = Array.from(s.rows, (k) => selected(k, unit));
    if (new Set(rows).size !== rows.length) throw new SmartingLslError("input");
    selections.eeg = Object.freeze({ rows: Object.freeze(rows), unit });
  }
  for (const kind of ["gyroscope", "accelerometer", "magnetometer"])
    if (v[kind] !== void 0) {
      const s = object(v[kind], ["x", "y", "z", "unit"]), unit = text(s.unit), x = selected(s.x, unit), y = selected(s.y, unit), z = selected(s.z, unit);
      if ((/* @__PURE__ */ new Set([x, y, z])).size !== 3) throw new SmartingLslError("input");
      selections[kind] = Object.freeze({ x, y, z, unit });
    }
  return Object.freeze({
    uid: text(v.uid),
    sourceId: text(v.sourceId, 4096),
    name: text(v.name, 4096),
    type: text(v.type),
    sampleRateHz: v.sampleRateHz,
    format: v.format,
    channels,
    ...selections
  });
}
async function readSmartingLslMetadata(d, input) {
  const c = validateSmartingLslConfig(input), p = await readLslProfile(
    d,
    {
      uid: c.uid,
      sourceId: c.sourceId,
      type: c.type,
      format: c.format,
      descFields: [],
      channelFields: [],
      optionalChannelFields: ["label", "name", "unit"],
      metadataRows: "optional"
    },
    (code) => new SmartingLslError(code)
  );
  if (p.descriptor.name !== c.name || p.descriptor.sampleRateHz !== c.sampleRateHz || p.descriptor.channels.length !== c.channels.length || p.descriptor.channels.some(
    (row, i) => row.key !== c.channels[i].key || row.label !== c.channels[i].label || row.unit !== c.channels[i].unit
  ) || p.channels.some(
    (row, i) => row.label === void 0 && row.name !== void 0 && row.name !== c.channels[i].label
  ))
    throw new SmartingLslError("metadata");
  return Object.freeze({
    profile: "host-pinned-smarting-lsl",
    descriptor: p.descriptor,
    clock: "original-lsl-seconds-not-utc",
    unitProvenance: "host-selected-row-map-native-units-retained",
    processing: "publisher-processing-unknown-not-reversed"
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

// src/integrations/smarting/lsl/device.ts
import {
  claimLslProfile,
  snapshotLslBatch
} from "../bridges/lsl-profile.js";
function profile(r) {
  const b = r.batch;
  return {
    source: b.source,
    streamId: b.streamId,
    sequence: b.sequence,
    sampleRateHz: b.sampleRateHz,
    clockId: b.clockId,
    timestamps: b.timestamps,
    channels: b.channels,
    smarting: r.smarting
  };
}
function smartingLslSourceDevice(input, options) {
  const config = validateSmartingLslConfig(input), connect = options.connect, maxSamples = smartingInteger(options.maxSamples ?? 4096, 1, 65536), maxValues = smartingInteger(options.maxValues ?? 262144, 1, 1048576), maxRetainedBytes = smartingInteger(
    options.maxRetainedBytes ?? 8388608,
    1024,
    67108864
  );
  if (typeof connect !== "function") throw new SmartingLslError("input");
  const states = /* @__PURE__ */ new WeakMap();
  const read = async (c) => {
    const b = await c.read();
    if (b === null) return null;
    const state = states.get(c);
    if (!state) throw new SmartingLslError("ownership");
    const expected = {
      source: state.source,
      descriptor: state.metadata.descriptor,
      sequence: state.sequence,
      maxSamples,
      maxValues,
      maxRetainedBytes
    };
    const batch = config.format === "double64" ? snapshotLslBatch(
      b,
      { ...expected, format: "double64" },
      (code) => new SmartingLslError(code)
    ) : snapshotLslBatch(b, expected, (code) => new SmartingLslError(code));
    state.sequence = b.sequence;
    return { batch, smarting: state.metadata };
  };
  const routes = {
    profile: { read, select: profile }
  };
  if (config.eeg) {
    const selection = config.eeg, indices = selection.rows.map(
      (k) => config.channels.findIndex((c) => c.key === k)
    );
    routes.eeg = {
      read,
      select: (r) => ({
        ...profile(r),
        unit: selection.unit,
        channels: indices.map((i) => r.batch.channels[i])
      })
    };
  }
  for (const kind of ["gyroscope", "accelerometer", "magnetometer"]) {
    const selection = config[kind];
    if (selection) {
      const indices = [selection.x, selection.y, selection.z].map(
        (k) => config.channels.findIndex((c) => c.key === k)
      );
      routes[kind] = {
        read,
        select: (r) => {
          const { channels, ...p } = profile(r);
          return {
            ...p,
            unit: selection.unit,
            x: channels[indices[0]].values,
            y: channels[indices[1]].values,
            z: channels[indices[2]].values
          };
        }
      };
    }
  }
  return pullDevice({
    id: "smarting:host-pinned-lsl",
    transport: "lsl",
    routes,
    emptyPollMs: options.emptyPollMs,
    maxEmptyPollMs: options.maxEmptyPollMs,
    connect: async (v, signal) => {
      const c = await connect(v, signal);
      claimLslProfile(c, (code) => new SmartingLslError(code));
      return c;
    },
    validate: async (c) => {
      const source = createSource(c.source), ready = await c.ready;
      if (!ready || !Array.isArray(ready.descriptors) || ready.descriptors.length !== 1)
        throw new SmartingLslError("metadata");
      const metadata = await readSmartingLslMetadata(
        ready.descriptors[0],
        config
      );
      states.set(c, { source, metadata });
    }
  });
}

// src/integrations/smarting/lsl/markers.ts
import {
  claimLslProfile as claimLslProfile2,
  readLslProfile as readLslProfile2,
  snapshotLslBatch as snapshotLslBatch2
} from "../bridges/lsl-profile.js";
function validateSmartingLslMarkerConfig(input) {
  const c = smartingFields(input, [
    "uid",
    "sourceId",
    "name",
    "type",
    "sampleRateHz",
    "format",
    "channels"
  ]);
  if (c.type !== "Markers" || c.sampleRateHz !== 0 || !["string", "int32"].includes(c.format) || !Array.isArray(c.channels) || c.channels.length !== 1)
    throw new SmartingLslError("input");
  const row = smartingFields(c.channels[0], ["key", "label", "unit"]);
  if (row.key !== "channel:0") throw new SmartingLslError("input");
  return Object.freeze({
    uid: smartingText(c.uid),
    sourceId: smartingText(c.sourceId, 4096),
    name: smartingText(c.name, 4096),
    type: "Markers",
    sampleRateHz: 0,
    format: c.format,
    channels: Object.freeze([
      Object.freeze({
        key: "channel:0",
        label: smartingText(row.label),
        unit: smartingText(row.unit)
      })
    ])
  });
}
async function readSmartingLslMarkerMetadata(d, input) {
  const c = validateSmartingLslMarkerConfig(input), p = await readLslProfile2(
    d,
    {
      uid: c.uid,
      sourceId: c.sourceId,
      type: "Markers",
      format: c.format,
      irregular: true,
      metadataRows: "optional",
      descFields: [],
      channelFields: [],
      optionalChannelFields: ["label", "name", "unit"]
    },
    (code) => new SmartingLslError(code)
  );
  if (p.descriptor.name !== c.name || p.descriptor.channels.length !== 1 || p.descriptor.channels[0].key !== c.channels[0].key || p.descriptor.channels[0].label !== c.channels[0].label || p.descriptor.channels[0].unit !== c.channels[0].unit || p.channels.some(
    (row, i) => row.label === void 0 && row.name !== void 0 && row.name !== c.channels[i].label
  ))
    throw new SmartingLslError("metadata");
  return Object.freeze({
    profile: "host-pinned-smarting-lsl-markers",
    descriptor: p.descriptor,
    clock: "original-lsl-seconds-not-utc",
    interpretation: "opaque-native-codes-no-trimming-parsing-or-edge-filter",
    origin: "selected-publisher-not-assumed-headset-events"
  });
}
function smartingLslEvents(reading, maxEvents = 4096) {
  smartingInteger(maxEvents, 1, 65536);
  const b = reading?.batch, values = b?.channels?.[0]?.values, format = reading?.smarting?.descriptor?.metadata?.format;
  if (reading?.smarting?.profile !== "host-pinned-smarting-lsl-markers" || !b || b.sampleRateHz !== 0 || b.channels.length !== 1 || !(b.timestamps instanceof Float64Array) || !(b.timestamps.buffer instanceof ArrayBuffer) || !b.clockId || typeof b.clockId !== "string" || b.clockId.length > 1024 || b.timestamps.length < 1 || values?.length !== b.timestamps.length || (format === "string" ? !Array.isArray(values) : format !== "int32" || !(values instanceof Int32Array) || !(values.buffer instanceof ArrayBuffer)))
    throw new SmartingLslError("format");
  if (b.timestamps.length > maxEvents) throw new SmartingLslError("capacity");
  return Array.from(b.timestamps, (t, i) => {
    const value = values[i];
    if (!Number.isFinite(t) || (format === "string" ? typeof value !== "string" : typeof value !== "number"))
      throw new SmartingLslError("format");
    return {
      clock: { kind: "device", value: t, unit: "s", clockId: b.clockId },
      code: { system: "smarting-lsl-marker", value }
    };
  });
}
function smartingLslMarkerSourceDevice(input, options) {
  const config = validateSmartingLslMarkerConfig(input), connect = options.connect, maxSamples = smartingInteger(options.maxSamples ?? 4096, 1, 65536), maxValues = smartingInteger(options.maxValues ?? 262144, 1, 1048576), maxRetainedBytes = smartingInteger(
    options.maxRetainedBytes ?? 8388608,
    1024,
    67108864
  ), maxEvents = smartingInteger(options.maxEvents ?? 4096, 1, 65536);
  if (typeof connect !== "function") throw new SmartingLslError("input");
  const states = /* @__PURE__ */ new WeakMap();
  const read = async (c) => {
    const input2 = await c.read();
    if (input2 === null) return null;
    const s = states.get(c);
    if (!s) throw new SmartingLslError("ownership");
    const expected = {
      source: s.source,
      descriptor: s.metadata.descriptor,
      sequence: s.sequence,
      maxSamples: Math.min(maxSamples, maxEvents),
      maxValues,
      maxRetainedBytes
    };
    const batch = config.format === "int32" ? snapshotLslBatch2(
      input2,
      { ...expected, format: "int32" },
      (code) => new SmartingLslError(code)
    ) : snapshotLslBatch2(
      input2,
      { ...expected, format: "string" },
      (code) => new SmartingLslError(code)
    );
    s.sequence = input2.sequence;
    return { batch, smarting: s.metadata };
  };
  return pullDevice({
    id: "smarting:host-pinned-lsl-markers",
    transport: "lsl",
    routes: {
      events: { read, select: (r) => smartingLslEvents(r, maxEvents) }
    },
    emptyPollMs: options.emptyPollMs,
    maxEmptyPollMs: options.maxEmptyPollMs,
    connect: async (v, signal) => {
      const c = await connect(v, signal);
      claimLslProfile2(c, (code) => new SmartingLslError(code));
      return c;
    },
    validate: async (c) => {
      const source = createSource(c.source), ready = await c.ready;
      if (!ready || !Array.isArray(ready.descriptors) || ready.descriptors.length !== 1)
        throw new SmartingLslError("metadata");
      const metadata = await readSmartingLslMarkerMetadata(
        ready.descriptors[0],
        config
      );
      states.set(c, { source, metadata });
    }
  });
}
export {
  SmartingLslError,
  readSmartingLslMarkerMetadata,
  readSmartingLslMetadata,
  smartingLslEvents,
  smartingLslMarkerSourceDevice,
  smartingLslSourceDevice,
  validateSmartingLslConfig,
  validateSmartingLslMarkerConfig
};
