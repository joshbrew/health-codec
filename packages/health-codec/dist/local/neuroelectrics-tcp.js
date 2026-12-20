// src/integrations/neuroelectrics/tcp/types.ts
var NeuroelectricsTcpError = class extends Error {
  constructor(code) {
    super(`Neuroelectrics NIC TCP: ${code}`);
    this.code = code;
    this.name = "NeuroelectricsTcpError";
  }
  code;
};

// src/integrations/neuroelectrics/tcp/codec.ts
function tcpFields(v, keys) {
  if (!v || typeof v !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(v)))
    throw new NeuroelectricsTcpError("input");
  const result = {};
  for (const k of Reflect.ownKeys(v)) {
    if (typeof k !== "string" || !keys.includes(k)) throw new NeuroelectricsTcpError("input");
    const d = Object.getOwnPropertyDescriptor(v, k);
    if (!d.enumerable || !("value" in d)) throw new NeuroelectricsTcpError("input");
    result[k] = d.value;
  }
  return result;
}
function tcpInteger(v, min, max) {
  if (typeof v !== "number" || !Number.isSafeInteger(v) || v < min || v > max)
    throw new NeuroelectricsTcpError("input");
  return v;
}
function validateNeuroelectricsTcpLayout(input) {
  const v = tcpFields(input, ["eeg", "markers", "sampleRateHz"]);
  if (!Array.isArray(v.eeg) || v.eeg.length < 1 || v.eeg.length > 256 || typeof v.markers !== "boolean" || typeof v.sampleRateHz !== "number" || !Number.isFinite(v.sampleRateHz) || v.sampleRateHz <= 0 || v.sampleRateHz > 1e6)
    throw new NeuroelectricsTcpError("input");
  const eeg = Array.from(v.eeg, (row) => {
    const c = tcpFields(row, ["label"]);
    if (typeof c.label !== "string" || !c.label.length || c.label.length > 256 || /[\x00-\x1f\x7f]/.test(c.label))
      throw new NeuroelectricsTcpError("input");
    return Object.freeze({ label: c.label });
  });
  return Object.freeze({
    eeg: Object.freeze(eeg),
    markers: v.markers,
    sampleRateHz: v.sampleRateHz
  });
}
function createNeuroelectricsTcpDecoder(input, options = {}) {
  const layout = validateNeuroelectricsTcpLayout(input), o = tcpFields(options, ["batchSamples"]), batch = tcpInteger(o.batchSamples ?? 128, 1, 4096), width = (layout.eeg.length + Number(layout.markers)) * 4;
  if (batch * width * 2 > 4194304) throw new NeuroelectricsTcpError("capacity");
  let buffer = new Uint8Array(batch * width), pending = 0, frames = 0, closed = false;
  const stats = () => Object.freeze({
    closed,
    frames,
    pendingBytes: pending,
    workspaceBytes: buffer?.byteLength ?? 0
  });
  const check = () => {
    if (closed) throw new NeuroelectricsTcpError("closed");
  };
  const close = () => {
    closed = true;
    buffer = void 0;
    pending = 0;
  };
  function feed(bytes, emit) {
    check();
    if (!(bytes instanceof Uint8Array) || !(bytes.buffer instanceof ArrayBuffer) || bytes.length > 1048576 || typeof emit !== "function")
      throw new NeuroelectricsTcpError("input");
    let offset = 0;
    while (offset < bytes.length) {
      const count = Math.min(buffer.length - pending, bytes.length - offset);
      buffer.set(bytes.subarray(offset, offset + count), pending);
      offset += count;
      pending += count;
      const n = Math.floor(pending / width);
      if (!n) continue;
      if (!Number.isSafeInteger(frames + n)) {
        close();
        throw new NeuroelectricsTcpError("sequence");
      }
      const raw = buffer.slice(0, n * width), view = new DataView(raw.buffer), rows = layout.eeg.map(() => new Int32Array(n)), markers = layout.markers ? new Int32Array(n) : void 0;
      for (let i = 0, at = 0; i < n; i++) {
        for (const row of rows) {
          row[i] = view.getInt32(at, false);
          at += 4;
        }
        if (markers) {
          markers[i] = view.getInt32(at, false);
          at += 4;
        }
      }
      const packet = Object.freeze({
        format: "neuroelectrics-nic-tcp-int32be",
        layout,
        firstSample: frames,
        sampleCount: n,
        bytes: raw,
        channels: Object.freeze(
          rows.map(
            (values, channelIndex) => Object.freeze({
              channelIndex,
              label: layout.eeg[channelIndex].label,
              unit: "nV",
              values
            })
          )
        ),
        ...markers ? { markers } : {}
      });
      frames += n;
      buffer.copyWithin(0, n * width, pending);
      pending -= n * width;
      if (emit(packet) === false) return offset;
      check();
    }
    return offset;
  }
  return Object.freeze({
    layout,
    feed,
    stats,
    close,
    finish() {
      check();
      const incomplete = pending !== 0;
      close();
      if (incomplete) throw new NeuroelectricsTcpError("format");
    }
  });
}
function encodeNeuroelectricsTcpMarker(code) {
  tcpInteger(code, -2147483647, 2147483647);
  if (code === 0) throw new NeuroelectricsTcpError("input");
  return new TextEncoder().encode(`<TRIGGER>${code}</TRIGGER>`);
}

// src/integrations/neuroelectrics/tcp/client.ts
import {
  openByteSession,
  runByteSessionIo
} from "./byte-session.js";
var ownedSessions = /* @__PURE__ */ new WeakSet();
var isOwnedNeuroelectricsTcpSession = (v) => ownedSessions.has(v);
async function openNeuroelectricsTcp(layout, input) {
  tcpFields(input, [
    "source",
    "openPort",
    "signal",
    "timeoutMs",
    "closeTimeoutMs",
    "maxChunkBytes",
    "batchSamples",
    "markerWrites"
  ]);
  const o = { ...input }, decoder = createNeuroelectricsTcpDecoder(layout, {
    batchSamples: o.batchSamples
  });
  if (typeof o.openPort !== "function" || o.markerWrites !== void 0 && typeof o.markerWrites !== "boolean")
    throw new NeuroelectricsTcpError("input");
  const identity = tcpFields(o.source, [
    "targetUserId",
    "connectionId",
    "deviceId",
    "transport"
  ]);
  for (const key of [
    "targetUserId",
    "connectionId",
    "deviceId",
    "transport"
  ]) {
    const value = identity[key];
    if (typeof value !== "string" || !value.trim() || value.length > 256 || /[\x00-\x1f\x7f]/.test(value))
      throw new NeuroelectricsTcpError("input");
  }
  o.source = Object.freeze({
    targetUserId: identity.targetUserId,
    connectionId: identity.connectionId,
    deviceId: identity.deviceId,
    transport: identity.transport
  });
  let port, writing = false;
  try {
    const inner = await openByteSession(
      { ...o, openPort: async (signal) => port = await o.openPort(signal) },
      decoder,
      (packet, meta) => ({
        ...meta,
        packet,
        clockId: `neuroelectrics-tcp:${JSON.stringify([meta.source.targetUserId, meta.source.connectionId, meta.source.deviceId])}`,
        clock: "connection-local-count-no-source-timestamp",
        sourceLoss: "not-observable"
      }),
      4,
      NeuroelectricsTcpError
    );
    if (o.markerWrites === true && typeof port.write !== "function") {
      await inner.close();
      throw new NeuroelectricsTcpError("ownership");
    }
    let closing;
    const aborted = () => {
      void close();
    };
    const close = () => {
      o.signal?.removeEventListener("abort", aborted);
      return closing ??= inner.close().then((r) => {
        decoder.close();
        return r;
      });
    };
    o.signal?.addEventListener("abort", aborted, { once: true });
    if (o.signal?.aborted) {
      await close();
      throw new NeuroelectricsTcpError("aborted");
    }
    const session = {
      ...inner,
      layout: decoder.layout,
      ready: Promise.resolve(),
      close,
      read: async () => {
        try {
          return await inner.read();
        } catch (e) {
          if (!(e instanceof NeuroelectricsTcpError && e.code === "busy")) await close();
          throw e;
        }
      },
      ...o.markerWrites === true ? {
        writeMarker: async (code) => {
          const bytes = encodeNeuroelectricsTcpMarker(code);
          if (writing) throw new NeuroelectricsTcpError("busy");
          writing = true;
          try {
            await runByteSessionIo(
              inner,
              () => port.write(bytes.slice())
            );
            return {
              code,
              bytes,
              transportWritten: true,
              nicAcknowledged: false
            };
          } catch (e) {
            await close();
            throw e;
          } finally {
            writing = false;
          }
        }
      } : {}
    };
    Object.defineProperty(session, "closed", {
      get: () => inner.closed,
      enumerable: true
    });
    ownedSessions.add(session);
    return Object.freeze(session);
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

// src/integrations/neuroelectrics/tcp/device.ts
function neuroelectricsTcpEvents(r) {
  const p = r?.packet, markers = p?.markers;
  if (!p || !Number.isSafeInteger(p.firstSample) || p.firstSample < 0 || !Number.isSafeInteger(p.sampleCount) || p.sampleCount < 1 || p.sampleCount > 4096 || !Number.isSafeInteger(p.firstSample + p.sampleCount) || typeof r.clockId !== "string" || !r.clockId.length || r.clockId.length > 2048 || !Number.isFinite(p.layout?.sampleRateHz) || p.layout.sampleRateHz <= 0)
    throw new NeuroelectricsTcpError("format");
  if (!markers) {
    if (p.layout.markers !== false) throw new NeuroelectricsTcpError("format");
    return [];
  }
  if (!(markers instanceof Int32Array) || !(markers.buffer instanceof ArrayBuffer) || markers.buffer.byteLength > 4194304 || markers.length !== p.sampleCount || p.layout.markers !== true)
    throw new NeuroelectricsTcpError("format");
  const events = [];
  for (let at = 0; at < markers.length; at++) {
    const code = markers[at];
    if (code !== 0)
      events.push({
        clock: {
          kind: "sample",
          index: r.packet.firstSample + at,
          sampleRateHz: r.packet.layout.sampleRateHz,
          clockId: r.clockId
        },
        code: { system: "neuroelectrics-nic-marker", value: code }
      });
  }
  return events;
}
var claimed = /* @__PURE__ */ new WeakSet();
function neuroelectricsTcpSourceDevice(input, options) {
  const layout = validateNeuroelectricsTcpLayout(input);
  if (typeof options.connect !== "function") throw new NeuroelectricsTcpError("input");
  const read = (c) => c.read();
  const routes = {
    eeg: {
      read,
      select(r) {
        const { packet, ...native } = r;
        return {
          ...native,
          unit: "nV",
          sampleRateHz: packet.layout.sampleRateHz,
          firstSample: packet.firstSample,
          sampleCount: packet.sampleCount,
          channels: packet.channels
        };
      }
    },
    ...layout.markers ? { events: { read, select: neuroelectricsTcpEvents } } : {}
  };
  const connect = options.connect;
  return pullDevice({
    id: "neuroelectrics:nic-tcp",
    transport: "tcp",
    routes,
    emptyPollMs: options.emptyPollMs,
    maxEmptyPollMs: options.maxEmptyPollMs,
    connect: async (v, signal) => {
      const c = await connect(v, signal);
      if (!c || !isOwnedNeuroelectricsTcpSession(c) || c.closed || claimed.has(c))
        throw new NeuroelectricsTcpError("ownership");
      claimed.add(c);
      return c;
    },
    validate(c) {
      const actual = validateNeuroelectricsTcpLayout(c.layout);
      if (JSON.stringify(actual) !== JSON.stringify(layout))
        throw new NeuroelectricsTcpError("ownership");
    }
  });
}
export {
  NeuroelectricsTcpError,
  createNeuroelectricsTcpDecoder,
  encodeNeuroelectricsTcpMarker,
  neuroelectricsTcpEvents,
  neuroelectricsTcpSourceDevice,
  openNeuroelectricsTcp,
  validateNeuroelectricsTcpLayout
};
