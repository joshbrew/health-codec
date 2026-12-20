// src/integrations/masimo/types.ts
var MasimoError = class extends Error {
  constructor(code) {
    super(`Masimo ${code}`);
    this.code = code;
    this.name = "MasimoError";
  }
  code;
};

// src/integrations/masimo/codec.ts
var required = ["SN", "SPO2", "BPM", "PI", "SPCO", "SPMET", "DESAT", "PIDELTA", "PVI", "ALARM", "EXC"];
function masimoOptions(input) {
  if (!input || input.profile !== "radical7-service-4649a" || !["crlf", "lf"].includes(input.lineEnding)) throw new MasimoError("input");
  const maxLineBytes = input.maxLineBytes ?? 512;
  if (!Number.isSafeInteger(maxLineBytes) || maxLineBytes < 128 || maxLineBytes > 4096) throw new MasimoError("input");
  return { profile: input.profile, lineEnding: input.lineEnding, maxLineBytes };
}
function value(raw, unit) {
  const native = unit === "%" ? raw.endsWith("%") ? raw.slice(0, -1) : "" : raw;
  if (!/^(?:\d+(?:\.\d+)?|-+(?:\.-+)?)$/.test(native)) throw new MasimoError("format");
  const number = native.includes("-") ? null : Number(native);
  if (number !== null && !Number.isFinite(number)) throw new MasimoError("format");
  return { value: number, unit, raw, validity: "not-interpreted" };
}
function decodeMasimoAscii1(body, options) {
  const o = masimoOptions(options);
  if (!(body instanceof Uint8Array) || !(body.buffer instanceof ArrayBuffer) || !body.length || body.length > o.maxLineBytes) throw new MasimoError("capacity");
  for (const c of body) if (c < 32 || c > 126) throw new MasimoError("format");
  const text = new TextDecoder("ascii").decode(body);
  const head = /^(\d{2})\/(\d{2})\/(\d{2}) (\d{2}):(\d{2}):(\d{2}) (.+)$/.exec(text);
  if (!head) throw new MasimoError("format");
  const [month, day, yearOfCentury, hour, minute, second] = head.slice(1, 7).map(Number);
  const monthDays = [31, yearOfCentury % 4 === 0 ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  if (month < 1 || month > 12 || day < 1 || day > monthDays[month - 1] || hour > 23 || minute > 59 || second > 59) throw new MasimoError("format");
  const fields = /* @__PURE__ */ Object.create(null);
  for (const token of head[7].split(" ")) {
    const pair = /^([A-Z][A-Z0-9_]{0,31})=([!-<>-~]{1,64})$/.exec(token);
    if (!pair || Object.hasOwn(fields, pair[1])) throw new MasimoError("format");
    fields[pair[1]] = pair[2];
  }
  if (required.some((key) => !Object.hasOwn(fields, key)) || !/^\d{1,32}$/.test(fields.SN)) throw new MasimoError("format");
  return {
    profile: o.profile,
    raw: Uint8Array.from(body),
    text,
    calendar: { date: text.slice(0, 8), time: text.slice(9, 17), month, day, yearOfCentury, hour, minute, second, clock: "device-local-unresolved-century" },
    serialNumber: fields.SN,
    oxygenSaturation: value(fields.SPO2, "%"),
    pulseRate: value(fields.BPM, "beats/min"),
    perfusionIndex: value(fields.PI, "%"),
    carboxyhemoglobin: value(fields.SPCO, "%"),
    methemoglobin: value(fields.SPMET, "%"),
    native: { desat: fields.DESAT, piDelta: fields.PIDELTA, pvi: fields.PVI, alarm: fields.ALARM, exception: fields.EXC },
    fields: Object.freeze(fields),
    integrity: "ascii-record-only"
  };
}
function createMasimoAscii1Decoder(input) {
  const options = masimoOptions(input), buffer = new Uint8Array(options.maxLineBytes + 1);
  let length = 0, receivedBytes = 0, acceptedPackets = 0, feeding = false, terminal;
  const stats = () => ({ receivedBytes, acceptedPackets, pendingBytes: length, failed: !!terminal });
  return Object.freeze({ stats, feed(bytes, emit) {
    if (terminal) throw terminal;
    if (feeding) throw new MasimoError("busy");
    if (!(bytes instanceof Uint8Array) || !(bytes.buffer instanceof ArrayBuffer) || typeof emit !== "function") throw new MasimoError("input");
    feeding = true;
    let used = 0;
    try {
      for (const byte of bytes) {
        used++;
        receivedBytes++;
        if (byte === 10) {
          const cr = options.lineEnding === "crlf";
          if (cr && (!length || buffer[length - 1] !== 13)) throw new MasimoError("format");
          const size = length - (cr ? 1 : 0);
          if (!size || size > options.maxLineBytes) throw new MasimoError("format");
          const packet = decodeMasimoAscii1(buffer.subarray(0, size), options);
          length = 0;
          acceptedPackets++;
          if (emit(packet) === false) break;
        } else {
          if (byte === 13) {
            if (options.lineEnding !== "crlf" || length === 0 || buffer[length - 1] === 13) throw new MasimoError("format");
          } else if (byte < 32 || byte > 126 || length && buffer[length - 1] === 13) throw new MasimoError("format");
          if (length >= options.maxLineBytes + (byte === 13 ? 1 : 0)) throw new MasimoError("capacity");
          buffer[length++] = byte;
        }
      }
      return used;
    } catch (e) {
      terminal = e instanceof MasimoError ? e : new MasimoError("transport");
      throw terminal;
    } finally {
      feeding = false;
    }
  } });
}

// src/integrations/masimo/client.ts
import { openByteSession } from "./byte-session.js";
async function connectMasimoAscii1(input) {
  const options = { ...input };
  if (options.expectedSerialNumber !== void 0 && !/^\d{1,32}$/.test(options.expectedSerialNumber)) throw new MasimoError("input");
  return openByteSession(options, createMasimoAscii1Decoder(options), (packet, meta) => {
    if (options.expectedSerialNumber !== void 0 && packet.serialNumber !== options.expectedSerialNumber) throw new MasimoError("ownership");
    return { ...meta, packet };
  }, 1, MasimoError);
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
  for (const [key, value2] of Object.entries(options.routes ?? {})) {
    if (!Object.hasOwn(healthGetters, key) || !value2 || typeof value2.read !== "function" || typeof value2.select !== "function" || value2.raw !== void 0 && typeof value2.raw !== "function" || value2.readerKey !== void 0 && (typeof value2.readerKey !== "string" || !value2.readerKey.length || value2.readerKey.length > 256 || value2.readerKey.includes("\0")))
      throw new TypeError("Invalid pull route");
    routes.set(key, Object.freeze({ ...value2 }));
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

// src/integrations/masimo/device.ts
function masimoAscii1Device(input) {
  const options = { ...input, ...input.source ? { source: { ...input.source } } : {} };
  const read = (connection) => connection.read();
  return pullDevice({
    id: "masimo:radical7:service-ascii1",
    transport: "serial",
    routes: {
      heartRate: { read, select: (batch) => batch.packet.pulseRate },
      oxygenSaturation: { read, select: (batch) => batch.packet.oxygenSaturation }
    },
    connect(values, signal) {
      if (options.source && values.source && ["targetUserId", "connectionId", "deviceId", "transport"].some((k) => options.source[k] !== values.source[k])) throw new MasimoError("ownership");
      if (options.openPort && values.openPort && options.openPort !== values.openPort) throw new MasimoError("ownership");
      const source = options.source ?? values.source, openPort = options.openPort ?? values.openPort;
      if (!source || !openPort) throw new MasimoError("input");
      return connectMasimoAscii1({ ...options, source, openPort, signal });
    }
  });
}
export {
  MasimoError,
  connectMasimoAscii1,
  createMasimoAscii1Decoder,
  decodeMasimoAscii1,
  masimoAscii1Device
};
