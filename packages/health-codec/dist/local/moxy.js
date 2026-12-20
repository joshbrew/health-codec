// src/integrations/moxy/types.ts
var MoxyError = class extends Error {
  constructor(code) {
    super(`Moxy converter: ${code}`);
    this.code = code;
    this.name = "MoxyError";
  }
  code;
};

// src/integrations/moxy/codec.ts
function data(value, keys) {
  if (!value || typeof value !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(value)))
    throw new MoxyError("input");
  const out = /* @__PURE__ */ Object.create(null);
  for (const key of Reflect.ownKeys(value)) {
    if (typeof key !== "string" || !keys.includes(key))
      throw new MoxyError("input");
    const d = Object.getOwnPropertyDescriptor(value, key);
    if (!("value" in d)) throw new MoxyError("input");
    out[key] = d.value;
  }
  return out;
}
function assignments(value) {
  const result = /* @__PURE__ */ new Map();
  if (value === void 0) return result;
  if (!Array.isArray(value) || value.length > 15) throw new MoxyError("input");
  for (let i = 0; i < value.length; i++) {
    const d = Object.getOwnPropertyDescriptor(value, String(i));
    if (!d || !("value" in d)) throw new MoxyError("input");
    const row = data(d.value, ["channel", "profile"]), channel = row.channel, profile = row.profile;
    if (!Number.isInteger(channel) || channel < 1 || channel > 15 || result.has(channel) || !Number.isInteger(profile) || profile < 0 || profile > 8)
      throw new MoxyError("input");
    result.set(
      channel,
      Object.freeze({
        channel,
        profile
      })
    );
  }
  return result;
}
function input(bytes) {
  if (!(bytes instanceof Uint8Array) || !(bytes.buffer instanceof ArrayBuffer))
    throw new MoxyError("input");
}
function validAt(index, byte) {
  if (index === 0) return byte === 33;
  if (index === 1) return byte >= 49 && byte <= 63;
  if (index < 18) return byte >= 64 && byte <= 79;
  return byte === (index === 18 ? 13 : 10);
}
function project(raw, channels) {
  const page = new Uint8Array(8);
  for (let i = 0; i < 8; i++)
    page[i] = raw[2 + i * 2] & 15 | (raw[3 + i * 2] & 15) << 4;
  const channel = raw[1] - 48, assignment = channels.get(channel);
  const thb = page[4] | (page[5] & 15) << 8, smo2 = page[6] >> 6 | page[7] << 2;
  return {
    protocol: "moxy-ant-serial-rev-a",
    channel,
    pageNumber: page[0],
    raw,
    page,
    assignment,
    integrity: "framing-only-no-checksum",
    muscleOxygen: assignment?.profile === 1 && page[0] === 1 ? {
      thb: { raw: thb, value: thb * 0.01, scale: 0.01, unit: null },
      smo2: {
        raw: smo2,
        value: smo2 * 0.1,
        scale: 0.1,
        unit: "%",
        inDocumentedDisplayRange: smo2 <= 1e3
      },
      validity: "not-defined-by-selected-manual"
    } : void 0
  };
}
function decodeMoxyConverterFrame(bytes, options = {}) {
  const opts = data(options, ["channels"]), channels = assignments(opts.channels);
  input(bytes);
  if (bytes.length !== 20) throw new MoxyError("format");
  for (let i = 0; i < 20; i++)
    if (!validAt(i, bytes[i])) throw new MoxyError("format");
  return project(new Uint8Array(bytes), channels);
}
function createMoxyConverterDecoder(options = {}) {
  const opts = data(options, ["channels", "corruption", "maxChunkBytes"]), channels = assignments(opts.channels);
  const corruption = opts.corruption === void 0 ? "strict" : opts.corruption, max = opts.maxChunkBytes === void 0 ? 65536 : opts.maxChunkBytes;
  if (corruption !== "strict" && corruption !== "resync" || typeof max !== "number" || !Number.isInteger(max) || max < 1 || max > 1048576)
    throw new MoxyError("input");
  const buffer = new Uint8Array(20);
  let pending = 0, consumed = 0, accepted = 0, errors = 0, discarded = 0, faulted = false, busy = false;
  function idle() {
    if (busy) throw new MoxyError("state");
  }
  function ready() {
    idle();
    if (faulted) throw new MoxyError("state");
  }
  return {
    feed(bytes, emit) {
      ready();
      input(bytes);
      if (typeof emit !== "function") throw new MoxyError("input");
      if (bytes.length > max) throw new MoxyError("capacity");
      busy = true;
      try {
        for (let i = 0; i < bytes.length; i++) {
          const byte = bytes[i];
          consumed++;
          if (!validAt(pending, byte)) {
            errors++;
            if (corruption === "strict") {
              faulted = true;
              throw new MoxyError("format");
            }
            discarded += pending + 1;
            pending = 0;
            if (byte === 33) {
              buffer[pending++] = byte;
              discarded--;
            }
            continue;
          }
          buffer[pending++] = byte;
          if (pending === 20) {
            pending = 0;
            accepted++;
            const result = emit(project(new Uint8Array(buffer), channels));
            if (result === false) return i + 1;
            if (result !== void 0 && result !== true)
              throw new MoxyError("input");
          }
        }
        return bytes.length;
      } catch (error) {
        faulted = true;
        throw error;
      } finally {
        busy = false;
      }
    },
    finish() {
      ready();
      if (pending) {
        faulted = true;
        throw new MoxyError("truncated");
      }
    },
    reset() {
      idle();
      buffer.fill(0);
      pending = consumed = accepted = errors = discarded = 0;
      faulted = false;
    },
    stats() {
      return {
        consumedBytes: consumed,
        acceptedFrames: accepted,
        framingErrors: errors,
        discardedBytes: discarded,
        pendingBytes: pending,
        faulted
      };
    }
  };
}

// src/integrations/moxy/client.ts
import { openByteSession } from "./byte-session.js";
function record(value, allowed) {
  if (!value || typeof value !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(value)))
    throw new MoxyError("input");
  const out = /* @__PURE__ */ Object.create(null);
  const keys = Reflect.ownKeys(value);
  if (keys.length > allowed.length) throw new MoxyError("input");
  for (const key of keys) {
    if (typeof key !== "string" || !allowed.includes(key))
      throw new MoxyError("input");
    const d = Object.getOwnPropertyDescriptor(value, key);
    if (!("value" in d)) throw new MoxyError("input");
    out[key] = d.value;
  }
  return out;
}
function snapshotMoxyOptions(input2) {
  const o = record(input2, [
    "source",
    "openPort",
    "signal",
    "timeoutMs",
    "closeTimeoutMs",
    "maxChunkBytes",
    "channels",
    "corruption"
  ]);
  const s = record(o.source, [
    "targetUserId",
    "connectionId",
    "deviceId",
    "transport"
  ]);
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    const v = s[key];
    if (typeof v !== "string" || !v.trim() || v.length > 256 || v.includes("\0"))
      throw new MoxyError("input");
  }
  if (typeof o.openPort !== "function" || o.signal !== void 0 && !(o.signal instanceof AbortSignal))
    throw new MoxyError("input");
  for (const [key, max] of [
    ["timeoutMs", 3e5],
    ["closeTimeoutMs", 3e4]
  ]) {
    if (o[key] !== void 0 && (!Number.isSafeInteger(o[key]) || o[key] < 1 || o[key] > max))
      throw new MoxyError("input");
  }
  let channels;
  if (o.channels !== void 0) {
    const rows = o.channels;
    if (!Array.isArray(rows) || rows.length > 15) throw new MoxyError("input");
    const result = [];
    for (let i = 0; i < rows.length; i++) {
      const d = Object.getOwnPropertyDescriptor(rows, String(i));
      if (!d || !("value" in d)) throw new MoxyError("input");
      const row = record(d.value, ["channel", "profile"]);
      result.push(
        Object.freeze({ channel: row.channel, profile: row.profile })
      );
    }
    channels = Object.freeze(result);
  }
  const snapshot = Object.freeze({
    ...o,
    source: Object.freeze({ ...s }),
    channels
  });
  createMoxyConverterDecoder({
    channels,
    corruption: snapshot.corruption,
    maxChunkBytes: snapshot.maxChunkBytes
  });
  return snapshot;
}
function snapshotMoxyDeviceOptions(channel, input2) {
  const options = record(input2, [
    "source",
    "openPort",
    "timeoutMs",
    "closeTimeoutMs",
    "maxChunkBytes",
    "corruption"
  ]);
  return snapshotMoxyOptions({
    ...options,
    channels: [{ channel, profile: 1 }]
  });
}
async function connectMoxy(input2) {
  const options = snapshotMoxyOptions(input2);
  return openByteSession(
    options,
    createMoxyConverterDecoder({
      channels: options.channels,
      corruption: options.corruption,
      maxChunkBytes: options.maxChunkBytes
    }),
    (packet, meta) => ({
      ...meta,
      packet,
      clock: "host-receipt-no-device-clock",
      lossDetection: "framing-only-no-checksum-or-native-counter"
    }),
    1,
    MoxyError
  );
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
function healthReading(data2, raw = data2, standard) {
  return { data: data2, raw, ...standard === void 0 ? {} : { standard } };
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
        const data2 = route.select(raw, s.connection);
        if (data2 && typeof data2.then === "function")
          throw new LocalDeviceError("invalid-output");
        if (data2 === void 0) {
          s.ignored++;
          if (done) return;
          if (++skipped > maxSkip) throw new LocalDeviceError("capacity");
          continue;
        }
        skipped = 0;
        s.delivered++;
        yield healthReading(data2, route.raw ? route.raw(raw) : raw);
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
    async setup(input2, context) {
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
        const result = options.connect(input2, s.life.signal);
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
        await options.validate?.(s.connection, input2);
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

// src/integrations/moxy/device.ts
function moxyDevice(channel, input2) {
  const options = snapshotMoxyDeviceOptions(channel, input2);
  return pullDevice({
    id: `moxy:converter:${channel}`,
    transport: "serial",
    routes: {
      nirs: {
        read: (connection) => connection.read(),
        select: (reading) => reading.packet.channel === channel && reading.packet.muscleOxygen ? { ...reading.packet.muscleOxygen, channel, clock: reading.clock } : void 0
      }
    },
    connect(values, signal) {
      if (!values || typeof values !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(values)) || Reflect.ownKeys(values).length)
        throw new MoxyError("ownership");
      return connectMoxy({ ...options, signal });
    }
  });
}
export {
  MoxyError,
  connectMoxy,
  createMoxyConverterDecoder,
  decodeMoxyConverterFrame,
  moxyDevice
};
