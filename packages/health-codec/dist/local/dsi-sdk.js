// src/integrations/dsi/sdk/types.ts
var DsiSdkError = class extends Error {
  constructor(code) {
    super(`DSI SDK source: ${code}`);
    this.code = code;
    this.name = "DsiSdkError";
  }
  code;
};

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source2) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source2[key] !== "string" || !source2[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source2.targetUserId, connectionId: source2.connectionId, deviceId: source2.deviceId, transport: source2.transport });
}

// src/integrations/dsi/sdk/snapshot.ts
function object(v, keys) {
  if (!v || typeof v !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(v)))
    throw new DsiSdkError("input");
  const o = /* @__PURE__ */ Object.create(null);
  for (const k of Reflect.ownKeys(v)) {
    const d = Object.getOwnPropertyDescriptor(v, k);
    if (typeof k !== "string" || !keys.includes(k) || !d.enumerable || !("value" in d) || d.value === void 0)
      throw new DsiSdkError("input");
    o[k] = d.value;
  }
  return o;
}
function integer(v, min, max) {
  if (typeof v !== "number" || !Number.isSafeInteger(v) || v < min || v > max)
    throw new DsiSdkError("capacity");
  return v;
}
function list(v, min, max) {
  if (!Array.isArray(v) || Object.getPrototypeOf(v) !== Array.prototype || v.length < min || v.length > max || Reflect.ownKeys(v).length !== v.length + 1)
    throw new DsiSdkError("input");
  return Array.from({ length: v.length }, (_, i) => {
    const d = Object.getOwnPropertyDescriptor(v, String(i));
    if (!d || !d.enumerable || !("value" in d)) throw new DsiSdkError("input");
    return d.value;
  });
}
function source(v) {
  const s = object(v, [
    "targetUserId",
    "connectionId",
    "deviceId",
    "transport"
  ]);
  for (const k of Object.keys(s))
    if (typeof s[k] !== "string" || !s[k].length || s[k].length > 256 || /[\x00-\x1f\x7f]/.test(s[k]))
      throw new DsiSdkError("ownership");
  if (Object.keys(s).length !== 4) throw new DsiSdkError("ownership");
  return createSource(s);
}
function same(a, b) {
  if (a.targetUserId !== b.targetUserId || a.connectionId !== b.connectionId || a.deviceId !== b.deviceId || a.transport !== b.transport)
    throw new DsiSdkError("ownership");
}
var proto = Object.getPrototypeOf(Float64Array.prototype);
var buffer = Object.getOwnPropertyDescriptor(proto, "buffer").get;
var length = Object.getOwnPropertyDescriptor(proto, "length").get;
var backing = Object.getOwnPropertyDescriptor(
  ArrayBuffer.prototype,
  "byteLength"
).get;
function array(v, kind, max) {
  if (!ArrayBuffer.isView(v) || Object.getPrototypeOf(v) !== kind)
    throw new DsiSdkError("format");
  const b = buffer.call(v);
  if (!(b instanceof ArrayBuffer) || backing.call(b) > max)
    throw new DsiSdkError("capacity");
  return length.call(v);
}
function limits(v = {}) {
  const o = object(v, ["maxSamples", "maxValues", "maxRetainedBytes"]);
  return Object.freeze({
    maxSamples: integer(o.maxSamples ?? 4096, 1, 65536),
    maxValues: integer(o.maxValues ?? 262144, 1, 1048576),
    maxRetainedBytes: integer(o.maxRetainedBytes ?? 8388608, 1024, 67108864)
  });
}
var checked = /* @__PURE__ */ new WeakSet();
function snapshotDsiSdkText(input, maximum = 4096) {
  integer(maximum, 1, 16384);
  const t = object(input, ["bytes", "utf8"]);
  if (t.bytes === null) {
    if (t.utf8 !== null) throw new DsiSdkError("format");
    return Object.freeze({ bytes: null, utf8: null });
  }
  const n = array(t.bytes, Uint8Array.prototype, 262144);
  if (n > maximum) throw new DsiSdkError("capacity");
  const bytes = new Uint8Array(n);
  Uint8Array.prototype.set.call(bytes, t.bytes);
  if (bytes.includes(0)) throw new DsiSdkError("format");
  let utf8;
  try {
    utf8 = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
      bytes
    );
  } catch {
    utf8 = null;
  }
  if (t.utf8 !== utf8) throw new DsiSdkError("format");
  return Object.freeze({ bytes, utf8 });
}
function validateDsiSdkMetadata(input, expected) {
  if (checked.has(input)) {
    if (expected) same(input.source, expected);
    return input;
  }
  const m = object(input, [
    "profile",
    "source",
    "serialNumber",
    "apiVersion",
    "port",
    "firmware",
    "info",
    "montage",
    "reference",
    "factoryReference",
    "sampleRateHz",
    "sensorCount",
    "filterMode",
    "acquisitionMode",
    "impedanceDriverMode",
    "analogResetMode",
    "channels",
    "sources",
    "clock"
  ]);
  if (m.profile !== "dsi-c-api-1.13.1-signal" || m.apiVersion !== "1.13.1" || m.clock !== "sdk-callback-packet-seconds-origin-unverified" || typeof m.sampleRateHz !== "number")
    throw new DsiSdkError("metadata");
  const identity = source(m.source);
  if (expected) same(identity, expected);
  let retained = 0, owned = 0;
  const text = (v, maximum = 1024) => {
    const t = object(v, ["bytes", "utf8"]);
    if (t.bytes === null) {
      if (t.utf8 !== null) throw new DsiSdkError("format");
      return Object.freeze({ bytes: null, utf8: null });
    }
    const n = array(t.bytes, Uint8Array.prototype, 262144);
    if (n > maximum) throw new DsiSdkError("capacity");
    retained += backing.call(buffer.call(t.bytes));
    owned += n;
    if (retained > 262144 || owned > 262144) throw new DsiSdkError("capacity");
    return snapshotDsiSdkText(
      t,
      maximum
    );
  };
  const channels = list(m.channels, 0, 256).map((v, i) => {
    const c = object(v, [
      "channelIndex",
      "name",
      "expression",
      "isReferentialEeg",
      "isTrigger"
    ]);
    if (c.channelIndex !== i) throw new DsiSdkError("metadata");
    return Object.freeze({
      channelIndex: i,
      name: text(c.name),
      expression: text(c.expression),
      isReferentialEeg: integer(c.isReferentialEeg, -2147483648, 2147483647),
      isTrigger: integer(c.isTrigger, -2147483648, 2147483647)
    });
  });
  const sources = list(m.sources, 0, 256).map((v, i) => {
    const s = object(v, [
      "sourceIndex",
      "name",
      "isTrigger",
      "isSensor",
      "isReferentialEeg",
      "isFactoryReference",
      "isCommonModeSignal",
      "gain",
      "dcOffset"
    ]);
    if (s.sourceIndex !== i || typeof s.gain !== "number" || typeof s.dcOffset !== "number")
      throw new DsiSdkError("metadata");
    return Object.freeze({
      sourceIndex: i,
      name: text(s.name),
      isTrigger: integer(s.isTrigger, -2147483648, 2147483647),
      isSensor: integer(s.isSensor, -2147483648, 2147483647),
      isReferentialEeg: integer(s.isReferentialEeg, -2147483648, 2147483647),
      isFactoryReference: integer(
        s.isFactoryReference,
        -2147483648,
        2147483647
      ),
      isCommonModeSignal: integer(
        s.isCommonModeSignal,
        -2147483648,
        2147483647
      ),
      gain: s.gain,
      dcOffset: s.dcOffset
    });
  });
  if (channels.length + sources.length > 256) throw new DsiSdkError("capacity");
  const result = Object.freeze({
    ...m,
    source: identity,
    serialNumber: integer(m.serialNumber, 0, 4294967295),
    sensorCount: integer(m.sensorCount, 0, 4294967295),
    filterMode: integer(m.filterMode, -2147483648, 2147483647),
    acquisitionMode: integer(m.acquisitionMode, -2147483648, 2147483647),
    impedanceDriverMode: integer(
      m.impedanceDriverMode,
      -2147483648,
      2147483647
    ),
    analogResetMode: integer(m.analogResetMode, -2147483648, 2147483647),
    port: text(m.port),
    firmware: text(m.firmware),
    info: text(m.info, 16384),
    montage: text(m.montage),
    reference: text(m.reference),
    factoryReference: text(m.factoryReference),
    channels: Object.freeze(channels),
    sources: Object.freeze(sources)
  });
  checked.add(result);
  return result;
}
function validateDsiSdkChunk(input, metadata, bounds = {}, previous) {
  const l = limits(bounds), m = validateDsiSdkMetadata(metadata), v = object(input, [
    "source",
    "sequence",
    "receivedTimeNs",
    "sampleCount",
    "samples",
    "queue"
  ]), identity = source(v.source);
  if (!m.channels.length || !Number.isFinite(m.sampleRateHz) || m.sampleRateHz <= 0 || m.sampleRateHz > 1e6)
    throw new DsiSdkError("metadata");
  same(identity, m.source);
  const sequence = integer(v.sequence, 0, Number.MAX_SAFE_INTEGER);
  if (previous !== void 0 && sequence <= integer(previous, 0, Number.MAX_SAFE_INTEGER))
    throw new DsiSdkError("sequence");
  if (typeof v.receivedTimeNs !== "bigint" || v.receivedTimeNs < 0n || v.receivedTimeNs > 18446744073709551615n)
    throw new DsiSdkError("format");
  const sampleCount = integer(v.sampleCount, 1, l.maxSamples), width = m.channels.length + m.sources.length + 1, count = integer(sampleCount * width, 1, l.maxValues);
  if (array(v.samples, Float64Array.prototype, l.maxRetainedBytes) !== count || count * 16 > l.maxRetainedBytes)
    throw new DsiSdkError("capacity");
  const q = object(v.queue, [
    "bufferedSamples",
    "capacitySamples",
    "highWaterSamples",
    "observedCallbacks",
    "overflowed"
  ]), capacitySamples = integer(q.capacitySamples, 1, 65536), bufferedSamples = integer(q.bufferedSamples, 0, capacitySamples), highWaterSamples = integer(q.highWaterSamples, 1, capacitySamples);
  if (q.overflowed !== false || highWaterSamples < sampleCount + bufferedSamples || typeof q.observedCallbacks !== "bigint" || q.observedCallbacks < BigInt(sampleCount + bufferedSamples))
    throw new DsiSdkError("format");
  for (let i = width - 1; i < count; i += width)
    if (!Number.isFinite(v.samples[i])) throw new DsiSdkError("format");
  return {
    source: identity,
    sequence,
    receivedTimeNs: v.receivedTimeNs,
    sampleCount,
    samples: v.samples,
    queue: {
      bufferedSamples,
      capacitySamples,
      highWaterSamples,
      observedCallbacks: q.observedCallbacks,
      overflowed: false
    }
  };
}
function snapshotDsiSdkChunk(input, metadata, bounds = {}, previous) {
  const m = validateDsiSdkMetadata(metadata), v = validateDsiSdkChunk(input, m, bounds, previous), { sampleCount } = v, width = m.channels.length + m.sources.length + 1, count = v.samples.length;
  const samples = new Float64Array(count);
  Float64Array.prototype.set.call(samples, v.samples);
  const rows = Array.from(
    { length: width },
    () => new Float64Array(sampleCount)
  );
  for (let i = 0; i < sampleCount; i++)
    for (let j = 0; j < width; j++) rows[j][i] = samples[i * width + j];
  return {
    ...v,
    samples,
    metadata: m,
    channelRows: rows.slice(0, m.channels.length),
    sourceRows: rows.slice(m.channels.length, -1),
    packetTimes: rows[width - 1]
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

// src/integrations/dsi/sdk/device.ts
var claimed = /* @__PURE__ */ new WeakSet();
function dsiSdkSourceDevice(selection, input) {
  const selected = object(selection, ["eeg", "emg", "ecg", "eog"]), assigned = /* @__PURE__ */ new Set(), s = /* @__PURE__ */ Object.create(null);
  for (const [k, v] of Object.entries(selected))
    s[k] = Object.freeze(
      list(v, 1, 256).map((v2) => {
        const id = integer(v2, 0, 255);
        if (assigned.has(id)) throw new DsiSdkError("input");
        assigned.add(id);
        return id;
      })
    );
  const o = object(input, [
    "source",
    "connect",
    "emptyPollMs",
    "maxEmptyPollMs",
    "maxSamples",
    "maxValues",
    "maxRetainedBytes"
  ]), identity = source(o.source), connect = o.connect;
  if (typeof connect !== "function") throw new DsiSdkError("input");
  const bound = limits(
    Object.fromEntries(
      Object.entries(o).filter(
        ([k]) => ["maxSamples", "maxValues", "maxRetainedBytes"].includes(k)
      )
    )
  );
  const states = /* @__PURE__ */ new WeakMap();
  const state = (c) => {
    const s2 = states.get(c);
    if (!s2) throw new DsiSdkError("metadata");
    return s2;
  };
  const read = async (c) => {
    const r = await c.read();
    if (r === null) return null;
    const s2 = state(c), v = snapshotDsiSdkChunk(r, s2.metadata, bound, s2.sequence);
    s2.sequence = v.sequence;
    return v;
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
        select: (r) => {
          if ("profile" in r) return void 0;
          return {
            metric,
            source: r.source,
            sequence: r.sequence,
            sampleCount: r.sampleCount,
            sampleRateHz: r.metadata.sampleRateHz,
            packetTimes: r.packetTimes,
            receivedTimeNs: r.receivedTimeNs,
            clock: r.metadata.clock,
            unit: "device-native",
            channels: s[metric].map((i) => ({
              ...r.metadata.channels[i],
              values: r.channelRows[i]
            }))
          };
        }
      };
  return pullDevice({
    id: "dsi:c-api-1.13.1-source",
    transport: "native",
    emptyPollMs: input.emptyPollMs,
    maxEmptyPollMs: input.maxEmptyPollMs,
    connect: async (setup, signal) => {
      object(setup, []);
      const c = await connect(signal);
      if (!c || typeof c !== "object" || c.closed || claimed.has(c) || typeof c.read !== "function" || typeof c.close !== "function" || !c.ready || typeof c.ready.then !== "function")
        throw new DsiSdkError("ownership");
      claimed.add(c);
      return c;
    },
    validate: async (c) => {
      same(source(c.source), identity);
      const ready = object(await c.ready, ["metadata"]), metadata = validateDsiSdkMetadata(
        ready.metadata,
        identity
      );
      if (assigned.size && (!Number.isFinite(metadata.sampleRateHz) || metadata.sampleRateHz <= 0 || metadata.sampleRateHz > 1e6))
        throw new DsiSdkError("metadata");
      for (const i of assigned)
        if (!metadata.channels[i] || metadata.channels[i].isTrigger !== 0)
          throw new DsiSdkError("metadata");
      states.set(c, { metadata });
    },
    routes
  });
}
export {
  DsiSdkError,
  dsiSdkSourceDevice,
  snapshotDsiSdkChunk,
  snapshotDsiSdkText,
  validateDsiSdkChunk,
  validateDsiSdkMetadata
};
