// src/integrations/mentalab/types.ts
var MentalabError = class extends Error {
  constructor(code) {
    super(`Mentalab LSL: ${code}`);
    this.code = code;
    this.name = "MentalabError";
  }
  code;
};

// src/integrations/mentalab/metadata.ts
import { readLslProfile } from "../bridges/lsl-profile.js";
var mentalabMetrics = ["eeg", "emg", "ecg", "eog"];
var mentalabOrientationNames = [
  "ax",
  "ay",
  "az",
  "gx",
  "gy",
  "gz",
  "mx",
  "my",
  "mz",
  "quat_w",
  "quat_x",
  "quat_y",
  "quat_z"
];
var mentalabOrientationUnits = [
  "mg",
  "mg",
  "mg",
  "mdps",
  "mdps",
  "mdps",
  "mgauss",
  "mgauss",
  "mgauss",
  "1",
  "1",
  "1",
  "1"
];
function mentalabInteger(value, min, max) {
  if (!Number.isSafeInteger(value) || value < min || value > max)
    throw new MentalabError("capacity");
  return value;
}
function text(v) {
  if (typeof v !== "string" || !v.length || v.length > 256 || /[\x00-\x1f\x7f]/.test(v))
    throw new MentalabError("input");
}
function validateMentalabConfig(input) {
  if (!input || typeof input !== "object") throw new MentalabError("input");
  text(input.uid);
  text(input.deviceName);
  const base = {
    uid: input.uid,
    deviceName: input.deviceName,
    kind: input.kind
  };
  if (input.kind === "markers") return Object.freeze(base);
  if (input.kind === "orientation") {
    if (input.channelCount !== 9 && input.channelCount !== 13)
      throw new MentalabError("input");
    return Object.freeze({
      ...base,
      channelCount: input.channelCount
    });
  }
  if (input.kind !== "exg" || !Array.isArray(input.channelNames) || input.channelNames.length < 1 || input.channelNames.length > 32 || !Number.isFinite(input.sampleRateHz) || input.sampleRateHz <= 0 || input.sampleRateHz > 1e7)
    throw new MentalabError("input");
  const channelNames = Object.freeze(
    Array.from(input.channelNames, (v) => {
      text(v);
      return v;
    })
  ), selections = {};
  for (const metric of mentalabMetrics)
    if (input[metric] !== void 0) {
      const rows = input[metric];
      if (!Array.isArray(rows) || !rows.length || rows.length > channelNames.length)
        throw new MentalabError("input");
      const copy = Array.from(rows, (n) => {
        if (!Number.isInteger(n) || n < 0 || n >= channelNames.length)
          throw new MentalabError("input");
        return n;
      });
      if (new Set(copy).size !== copy.length) throw new MentalabError("input");
      selections[metric] = Object.freeze(copy);
    }
  if (!Object.keys(selections).length) throw new MentalabError("input");
  return Object.freeze({
    ...base,
    channelNames,
    sampleRateHz: input.sampleRateHz,
    ...selections
  });
}
async function readMentalabMetadata(input, value) {
  const config = validateMentalabConfig(
    value
  ), markers = config.kind === "markers", orientation = config.kind === "orientation", suffix = markers ? "_Marker" : orientation ? "_ORN" : "_ExG", sourceId = config.deviceName + (markers ? "_Markers" : suffix), p = await readLslProfile(
    input,
    {
      uid: config.uid,
      sourceId,
      type: markers ? "Markers" : orientation ? "ORN" : "ExG",
      format: markers ? "string" : "float32",
      irregular: markers,
      descFields: markers ? [] : ["manufacturer"],
      channelFields: markers ? [] : ["name", "unit", "type"],
      channelNameField: "name",
      metadataRows: markers ? 0 : orientation ? 13 : config.channelNames.length
    },
    (code) => new MentalabError(code)
  );
  const rate = markers ? 0 : orientation ? 20 : config.sampleRateHz, count = markers ? 1 : orientation ? config.channelCount : config.channelNames.length;
  if (p.descriptor.name !== config.deviceName + suffix || p.descriptor.sampleRateHz !== rate || p.descriptor.channels.length !== count || !markers && p.desc.manufacturer !== "Mentalab")
    throw new MentalabError("metadata");
  if (markers && (p.descriptor.channels[0].label !== "Channel 1" || p.descriptor.channels[0].unit !== "unknown"))
    throw new MentalabError("metadata");
  const channels = p.channels.map((r, index) => {
    const name = orientation ? mentalabOrientationNames[index] : !markers ? config.channelNames[index] : void 0, unit = orientation ? mentalabOrientationUnits[index] : "uV", type = orientation ? "ORN" : "ExG";
    if (r.name !== name || r.unit !== unit || r.type !== type || r.label !== void 0 && r.label !== name)
      throw new MentalabError("metadata");
    return Object.freeze({
      index,
      name,
      unit,
      type,
      transmitted: index < count
    });
  });
  return Object.freeze({
    profile: "mentalab-explorepy-e0263d7",
    kind: config.kind,
    manufacturer: markers ? null : "Mentalab",
    descriptor: p.descriptor,
    channels: Object.freeze(channels),
    clock: "publisher-push-time-no-utc",
    values: markers ? "publisher-marker-strings" : orientation ? "publisher-scaled-motion" : "publisher-scaled-rounded-uV"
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

// src/integrations/mentalab/device.ts
import {
  claimLslProfile,
  snapshotLslBatch
} from "../bridges/lsl-profile.js";
function mentalabLslDevice(input, options) {
  const config = validateMentalabConfig(
    input
  ), connect = options.connect, maxSamples = mentalabInteger(options.maxSamples ?? 4096, 1, 65536), maxValues = mentalabInteger(options.maxValues ?? 262144, 1, 1048576), maxRetainedBytes = mentalabInteger(
    options.maxRetainedBytes ?? 8388608,
    1024,
    67108864
  ), states = /* @__PURE__ */ new WeakMap();
  if (typeof connect !== "function") throw new MentalabError("input");
  const read = async (c) => {
    const b = await c.read();
    if (b === null) return null;
    const state = states.get(c);
    if (!state) throw new MentalabError("metadata");
    const limits = {
      source: state.source,
      descriptor: state.metadata.descriptor,
      sequence: state.sequence,
      maxSamples,
      maxValues,
      maxRetainedBytes
    }, error = (code) => new MentalabError(code), batch = config.kind === "markers" ? snapshotLslBatch(b, { ...limits, format: "string" }, error) : snapshotLslBatch(b, limits, error);
    state.sequence = batch.sequence;
    return { batch, mentalab: state.metadata };
  };
  const shared = (r) => ({
    source: r.batch.source,
    streamId: r.batch.streamId,
    sequence: r.batch.sequence,
    sampleRateHz: r.batch.sampleRateHz,
    clockId: r.batch.clockId,
    timestamps: r.batch.timestamps
  });
  const routes = {};
  if (config.kind === "markers")
    routes.events = {
      read,
      select: (r) => {
        const b = r.batch, raw = b.channels[0].values.map((value, i) => ({
          value,
          timestamp: b.timestamps[i],
          clockId: b.clockId,
          channel: "channel:0"
        }));
        return {
          data: {
            events: raw.map((v) => ({
              clock: {
                kind: "device",
                value: v.timestamp,
                unit: "s",
                clockId: v.clockId
              },
              code: { system: "Mentalab-explorepy-marker", value: v.value },
              channel: v.channel
            }))
          },
          raw,
          done: false
        };
      }
    };
  else if (config.kind === "exg") {
    for (const metric of mentalabMetrics)
      if (config[metric])
        routes[metric] = {
          read,
          select: (r) => ({
            ...shared(r),
            metric,
            mentalab: r.mentalab,
            channels: config[metric].map((i) => ({
              key: r.batch.channels[i].key,
              label: config.channelNames[i],
              index: i,
              unit: "uV",
              values: r.batch.channels[i].values
            }))
          })
        };
  }
  if (config.kind === "orientation")
    for (const [kind, start, unit] of [
      ["accelerometer", 0, "mg"],
      ["gyroscope", 3, "mdps"],
      ["magnetometer", 6, "mgauss"]
    ])
      routes[kind] = {
        read,
        select: (r) => {
          const b = r.batch;
          return {
            ...shared(r),
            kind,
            unit,
            x: b.channels[start].values,
            y: b.channels[start + 1].values,
            z: b.channels[start + 2].values,
            quaternion: config.channelCount === 13 ? {
              unit: "1",
              w: b.channels[9].values,
              x: b.channels[10].values,
              y: b.channels[11].values,
              z: b.channels[12].values
            } : void 0,
            mentalab: r.mentalab
          };
        }
      };
  return pullDevice({
    id: `mentalab:explorepy:${config.kind}`,
    transport: "lsl",
    emptyPollMs: options.emptyPollMs,
    maxEmptyPollMs: options.maxEmptyPollMs,
    connect: async (value, signal) => {
      const c = await connect(value, signal);
      claimLslProfile(c, (code) => new MentalabError(code));
      return c;
    },
    validate: async (c) => {
      const ready = await c.ready;
      if (!ready || !Array.isArray(ready.descriptors) || ready.descriptors.length !== 1)
        throw new MentalabError("metadata");
      const metadata = await readMentalabMetadata(
        ready.descriptors[0],
        config
      );
      states.set(c, { source: createSource(c.source), metadata });
    },
    routes
  });
}
export {
  MentalabError,
  mentalabLslDevice,
  readMentalabMetadata,
  validateMentalabConfig
};
