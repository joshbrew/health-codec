// src/integrations/moticon/endpoint/types.ts
var MoticonEndpointError = class extends Error {
  constructor(code) {
    super(`Moticon endpoint ${code}`);
    this.code = code;
    this.name = "MoticonEndpointError";
  }
  code;
};

// src/integrations/moticon/endpoint/codec.ts
function endpointFields(input, keys) {
  if (!input || typeof input !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(input)))
    throw new MoticonEndpointError("input");
  const out = /* @__PURE__ */ Object.create(null);
  for (const key of Reflect.ownKeys(input)) {
    const d = Object.getOwnPropertyDescriptor(input, key);
    if (typeof key !== "string" || !keys.includes(key) || !d.enumerable || !("value" in d))
      throw new MoticonEndpointError("input");
    if (d.value !== void 0) out[key] = d.value;
  }
  return out;
}
function endpointLimits(input) {
  const o = endpointFields(input, ["profile", "maxMessageBytes"]), max = o.maxMessageBytes === void 0 ? 65535 : o.maxMessageBytes;
  if (o.profile !== "opengo-guide-3.4-u16be" || !Number.isSafeInteger(max) || max < 0 || max > 65535)
    throw new MoticonEndpointError("input");
  return Object.freeze({
    profile: "opengo-guide-3.4-u16be",
    maxMessageBytes: max
  });
}
function createMoticonEndpointDecoder(input) {
  const o = endpointLimits(input);
  let workspace = new Uint8Array(o.maxMessageBytes + 2), pending = 0, expected = 2, messages = 0, consumedBytes = 0, closed = false, busy = false;
  const close = () => {
    closed = true;
    workspace = void 0;
    pending = 0;
    expected = 2;
  };
  const check = () => {
    if (closed) throw new MoticonEndpointError("closed");
  };
  const stats = () => Object.freeze({
    closed,
    messages,
    consumedBytes,
    pendingBytes: pending,
    declaredLength: pending >= 2 ? expected - 2 : null,
    workspaceBytes: workspace?.length ?? 0
  });
  return Object.freeze({
    stats,
    close,
    finish() {
      check();
      const incomplete = pending !== 0;
      close();
      if (incomplete) throw new MoticonEndpointError("format");
    },
    feed(bytes, emit) {
      check();
      if (busy) throw new MoticonEndpointError("busy");
      if (!(bytes instanceof Uint8Array) || !(bytes.buffer instanceof ArrayBuffer) || bytes.buffer.byteLength > 1048576 || bytes.length > 1048576 || typeof emit !== "function")
        throw new MoticonEndpointError("input");
      busy = true;
      let at = 0;
      try {
        while (at < bytes.length) {
          const n = Math.min(expected - pending, bytes.length - at);
          workspace.set(bytes.subarray(at, at + n), pending);
          pending += n;
          at += n;
          consumedBytes += n;
          if (!Number.isSafeInteger(consumedBytes)) throw new MoticonEndpointError("sequence");
          if (pending < expected) continue;
          if (expected === 2) {
            const length = workspace[0] * 256 + workspace[1];
            if (length > o.maxMessageBytes) throw new MoticonEndpointError("capacity");
            expected = length + 2;
            if (pending < expected) continue;
          }
          if (!Number.isSafeInteger(messages + 1)) throw new MoticonEndpointError("sequence");
          const raw = workspace.slice(0, expected), frame = Object.freeze({
            profile: o.profile,
            length: expected - 2,
            raw,
            payload: raw.subarray(2)
          });
          messages++;
          pending = 0;
          expected = 2;
          if (emit(frame) === false) return at;
          check();
        }
        return at;
      } catch (e) {
        close();
        throw e;
      } finally {
        busy = false;
      }
    }
  });
}

// src/integrations/moticon/endpoint/client.ts
import { openByteSession } from "./byte-session.js";

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/moticon/endpoint/client.ts
async function openMoticonEndpoint(input) {
  const o = endpointFields(input, [
    "profile",
    "maxMessageBytes",
    "source",
    "openPort",
    "signal",
    "timeoutMs",
    "closeTimeoutMs",
    "maxChunkBytes"
  ]), limits = endpointLimits({
    profile: o.profile,
    maxMessageBytes: o.maxMessageBytes
  }), s = endpointFields(o.source, [
    "targetUserId",
    "connectionId",
    "deviceId",
    "transport"
  ]);
  for (const k of ["targetUserId", "connectionId", "deviceId", "transport"])
    if (typeof s[k] !== "string" || !s[k].trim() || s[k].length > 256 || /[\x00-\x1f\x7f]/.test(s[k]))
      throw new MoticonEndpointError("input");
  if (typeof o.openPort !== "function" || o.signal !== void 0 && !(o.signal instanceof AbortSignal))
    throw new MoticonEndpointError("input");
  const source = createSource(s), decoder = createMoticonEndpointDecoder(limits), metadata = Object.freeze({
    ...limits,
    framing: "uint16-big-endian-payload-length",
    payload: "opaque-protobuf",
    schema: "not-provided"
  });
  try {
    const inner = await openByteSession(
      {
        ...o,
        source,
        openPort: o.openPort
      },
      decoder,
      (frame, meta) => ({ ...meta, frame }),
      1,
      MoticonEndpointError
    );
    let closing;
    const signal = o.signal;
    const abort = () => {
      void close();
    };
    const close = () => closing ??= inner.close().finally(() => {
      decoder.close();
      signal?.removeEventListener("abort", abort);
    });
    signal?.addEventListener("abort", abort, { once: true });
    if (signal?.aborted) void close();
    return Object.freeze({
      source,
      get closed() {
        return inner.closed;
      },
      metadata() {
        if (inner.closed) throw new MoticonEndpointError("closed");
        return metadata;
      },
      stats: decoder.stats,
      close,
      async read() {
        try {
          return await inner.read();
        } catch (e) {
          if (!(e instanceof MoticonEndpointError && e.code === "busy")) await close();
          throw e;
        }
      }
    });
  } catch (e) {
    decoder.close();
    throw e;
  }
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

// src/integrations/moticon/endpoint/device.ts
function moticonEndpointDevice(mapping, options) {
  const selected = endpointFields(mapping, ["activity", "profile"]), o = endpointFields(options, ["connect"]);
  if (!Object.keys(selected).length || Object.values(selected).some((v) => v !== true) || typeof o.connect !== "function")
    throw new MoticonEndpointError("input");
  const states = /* @__PURE__ */ new WeakMap();
  const next = async (c) => {
    const r = await c.read(), s = states.get(c), f = r?.frame;
    if (!r || !f || r.receivedPacketIndex !== s.next || !Number.isSafeInteger(s.next + 1) || !Number.isFinite(r.receivedTimeMs) || ["targetUserId", "connectionId", "deviceId", "transport"].some(
      (k) => r.source[k] !== s.source[k]
    ) || f.profile !== s.metadata.profile || !Number.isSafeInteger(f.length) || f.length < 0 || f.length > s.metadata.maxMessageBytes || !(f.raw instanceof Uint8Array) || !(f.raw.buffer instanceof ArrayBuffer) || f.raw.buffer.byteLength > 65537 || f.raw.length !== f.length + 2 || f.raw[0] * 256 + f.raw[1] !== f.length || !(f.payload instanceof Uint8Array) || f.payload.buffer !== f.raw.buffer || f.payload.byteOffset !== f.raw.byteOffset + 2 || f.payload.length !== f.length)
      throw new MoticonEndpointError("format");
    s.next++;
    return r;
  };
  const routes = Object.fromEntries(
    Object.keys(selected).map((k) => [
      k,
      k === "profile" ? {
        read: async (c) => states.get(c).metadata,
        select: (h) => h
      } : { read: next, select: (r) => r }
    ])
  );
  return pullDevice({
    id: "moticon-endpoint",
    transport: "moticon-endpoint-bytes",
    connect: o.connect,
    routes,
    validate: (c) => {
      const m = c.metadata();
      if (m?.profile !== "opengo-guide-3.4-u16be" || m.framing !== "uint16-big-endian-payload-length" || m.payload !== "opaque-protobuf" || m.schema !== "not-provided" || !Number.isSafeInteger(m.maxMessageBytes) || m.maxMessageBytes < 0 || m.maxMessageBytes > 65535)
        throw new MoticonEndpointError("format");
      const source = endpointFields(c.source, [
        "targetUserId",
        "connectionId",
        "deviceId",
        "transport"
      ]);
      for (const k of ["targetUserId", "connectionId", "deviceId", "transport"])
        if (typeof source[k] !== "string" || !source[k].trim() || source[k].length > 256 || /[\x00-\x1f\x7f]/.test(source[k]))
          throw new MoticonEndpointError("input");
      states.set(c, {
        metadata: Object.freeze({ ...m }),
        source: createSource(source),
        next: 0
      });
    }
  });
}
export {
  MoticonEndpointError,
  createMoticonEndpointDecoder,
  moticonEndpointDevice,
  openMoticonEndpoint
};
