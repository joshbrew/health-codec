// src/integrations/nonin/types.ts
var NoninError = class extends Error {
  constructor(code) {
    super(`Nonin ${code}`);
    this.code = code;
    this.name = "NoninError";
  }
  code;
};

// src/integrations/nonin/codec.ts
function noninInteger(n, min, max) {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new NoninError("input");
  return n;
}
function bytes(b, max) {
  if (!(b instanceof Uint8Array) || !(b.buffer instanceof ArrayBuffer) || b.length > max)
    throw new NoninError("input");
}
var pulse = (value) => ({
  value,
  unit: "beats/min",
  missing: value === 511,
  inDocumentedRange: value >= 18 && value <= 321
});
var saturation = (value) => ({
  value,
  unit: "%",
  missing: value === 127,
  inDocumentedRange: value <= 100
});
var hr = (a, b) => pulse((a & 3) << 7 | b & 127);
var spo2 = (b) => saturation(b & 127);
function basicStatus(byte) {
  return {
    byte,
    sensorDisconnect: !!(byte & 64),
    outOfTrack: !!(byte & 32),
    lowPerfusion: !!(byte & 16),
    marginalPerfusion: !!(byte & 8),
    artifact: !!(byte & 4)
  };
}
function waveStatus(byte) {
  return {
    byte,
    sensorDisconnect: !!(byte & 64),
    artifact: !!(byte & 32),
    outOfTrack: !!(byte & 16),
    sensorAlarm: !!(byte & 8),
    perfusion: ["unspecified", "green", "red", "yellow"][byte >> 1 & 3],
    sync: !!(byte & 1)
  };
}
function frameError(format, b) {
  if (format === 1)
    return !(b[0] & 128) || b[1] & 128 || b[2] & 128 ? "format" : void 0;
  if (format === 2 && b[0] !== 1 || !(b[format === 2 ? 1 : 0] & 128))
    return "format";
  return (b[0] + b[1] + b[2] + b[3] & 255) !== b[4] ? "checksum" : void 0;
}
function packet(format, raw) {
  if (format === 1)
    return {
      format,
      raw,
      status: basicStatus(raw[0]),
      pulseRate: { standard4: hr(raw[0], raw[1]) },
      oxygenSaturation: { standard4: spo2(raw[2]) },
      integrity: "framing-only"
    };
  const statuses = [], floating = new Uint8Array(25), samples = format === 2 ? new Uint8Array(25) : new Uint16Array(25);
  for (let i = 0; i < 25; i++) {
    const p = i * 5;
    statuses.push(waveStatus(raw[p + (format === 2 ? 1 : 0)]));
    floating[i] = raw[p + 3];
    samples[i] = format === 2 ? raw[p + 2] : raw[p + 1] * 256 + raw[p + 2];
  }
  const f = floating;
  return {
    format,
    raw,
    statuses,
    floating,
    firmwareRevision: f[3],
    pulseRate: {
      standard4: hr(f[0], f[1]),
      standard8: hr(f[13], f[14]),
      display4: hr(f[19], f[20]),
      display8: hr(f[21], f[22])
    },
    oxygenSaturation: {
      standard4: spo2(f[2]),
      standard8: spo2(f[15]),
      display4: spo2(f[8]),
      display8: spo2(f[16]),
      fast4: spo2(f[9]),
      beatToBeat: spo2(f[10])
    },
    ppg: {
      samples,
      encoding: format === 2 ? "vendor-compressed-8bit" : "vendor-pleth-16bit",
      nominalSampleRateHz: 75,
      statuses
    },
    integrity: "additive-checksum-and-packet-phase"
  };
}
function decodeNoninPacket(format, input) {
  if (![1, 2, 7].includes(format)) throw new NoninError("input");
  bytes(input, 125);
  if (input.length !== (format === 1 ? 3 : 125)) throw new NoninError("format");
  const raw = Uint8Array.from(input);
  for (let i = 0; i < raw.length; i += format === 1 ? 3 : 5) {
    const f = raw.subarray(i, i + (format === 1 ? 3 : 5)), error = frameError(format, f);
    if (error) throw new NoninError(error);
    if (format !== 1 && !!(f[format === 2 ? 1 : 0] & 1) !== (i === 0))
      throw new NoninError("format");
  }
  return packet(format, raw);
}
function createNoninDecoder(format, options = {}) {
  if (![1, 2, 7].includes(format) || options.corruption !== void 0 && !["fail", "resync"].includes(options.corruption))
    throw new NoninError("input");
  const corruption = options.corruption ?? "fail", size = format === 1 ? 3 : 5, frame = new Uint8Array(size), assembly = new Uint8Array(format === 1 ? 3 : 125);
  let used = 0, frames = 0, synchronized = false, feeding = false, terminal;
  let receivedBytes = 0, acceptedPackets = 0, discardedBytes = 0, discardedPackets = 0, checksumErrors = 0, framingErrors = 0;
  const stats = () => ({
    receivedBytes,
    acceptedPackets,
    discardedBytes,
    discardedPackets,
    checksumErrors,
    framingErrors,
    pendingBytes: used + frames * size
  });
  return Object.freeze({
    stats,
    feed(input, onPacket) {
      bytes(input, 1048576);
      if (typeof onPacket !== "function") throw new NoninError("input");
      if (terminal) throw terminal;
      if (feeding) throw new NoninError("busy");
      feeding = true;
      try {
        for (let i = 0; i < input.length; i++) {
          receivedBytes++;
          frame[used++] = input[i];
          if (used < size) continue;
          const error = frameError(format, frame), sync = format === 1 || !!(frame[format === 2 ? 1 : 0] & 1), wrongPhase = format !== 1 && synchronized && sync !== (frames === 0);
          if (error || wrongPhase) {
            if (synchronized) {
              if (error === "checksum") checksumErrors++;
              else framingErrors++;
              if (corruption === "fail") {
                terminal = new NoninError(error ?? "format");
                throw terminal;
              }
            }
            if (frames) {
              discardedPackets++;
              discardedBytes += frames * size;
              frames = 0;
            }
            synchronized = false;
            if (!error && sync) {
              assembly.set(frame);
              frames = 1;
              used = 0;
              synchronized = true;
              continue;
            }
            frame.copyWithin(0, 1);
            used = size - 1;
            discardedBytes++;
            continue;
          }
          if (!frames && !sync) {
            frame.copyWithin(0, 1);
            used = size - 1;
            discardedBytes++;
            continue;
          }
          synchronized = true;
          assembly.set(frame, frames * size);
          frames++;
          used = 0;
          if (format === 1 || frames === 25) {
            const value = packet(format, assembly.slice());
            frames = 0;
            acceptedPackets++;
            if (onPacket(value) === false) return i + 1;
          }
        }
        return input.length;
      } finally {
        feeding = false;
      }
    }
  });
}

// src/integrations/nonin/client.ts
import { openByteSession } from "./byte-session.js";
async function connectNonin(input) {
  const options = { ...input };
  return openByteSession(
    options,
    createNoninDecoder(options.format, { corruption: options.corruption }),
    (packet2, meta) => ({
      ...meta,
      packet: packet2,
      clock: "host-receipt-no-device-clock",
      lossDetection: options.format === 1 ? "framing-only" : "checksum-and-framing-only-no-sample-counter"
    }),
    125,
    NoninError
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

// src/integrations/nonin/device.ts
function noninDevice(format, input = {}) {
  if (![1, 2, 7].includes(format)) throw new NoninError("input");
  const options = {
    ...input,
    ...input.source ? { source: { ...input.source } } : {}
  };
  const read = (c) => c.read();
  const routes = {
    heartRate: { read, select: (b) => b.packet.pulseRate },
    oxygenSaturation: {
      read,
      select: (b) => b.packet.oxygenSaturation
    },
    ...format !== 1 ? {
      ppg: {
        read,
        select: (b) => b.packet.ppg
      }
    } : {}
  };
  return pullDevice({
    id: `nonin:oem3:${format}`,
    transport: "nonin-uart",
    routes,
    connect(values, signal) {
      if (options.source && values.source && ["targetUserId", "connectionId", "deviceId", "transport"].some(
        (k) => options.source[k] !== values.source[k]
      ))
        throw new NoninError("ownership");
      if (options.openPort && values.openPort && options.openPort !== values.openPort)
        throw new NoninError("ownership");
      const source = options.source ?? values.source, openPort = options.openPort ?? values.openPort;
      if (!source || !openPort) throw new NoninError("input");
      return connectNonin({ ...options, source, openPort, format, signal });
    }
  });
}

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/nonin/ascii7500.ts
import { openByteSession as openByteSession2 } from "./byte-session.js";
var model = (m) => {
  if (m !== "7500" && m !== "7500FO") throw new NoninError("input");
  return m;
};
function ownedBytes(input, max) {
  if (!(input instanceof Uint8Array) || !(input.buffer instanceof ArrayBuffer))
    throw new NoninError("input");
  if (input.length > max) throw new NoninError("capacity");
}
var quantity = (token, unit, min, max) => {
  token = token.trim();
  if (!/^\d{1,3}$/.test(token))
    return {
      token,
      unit,
      interpretation: "uninterpreted-token",
      validity: "not-transmitted"
    };
  const value = Number(token);
  return {
    token,
    unit,
    value,
    inDocumentedRange: value >= min && value <= max,
    interpretation: "numeric",
    validity: "not-transmitted"
  };
};
function decodeNonin7500Line(selectedModel, input, maxLineBytes = 256) {
  model(selectedModel);
  noninInteger(maxLineBytes, 32, 4096);
  ownedBytes(input, maxLineBytes);
  if (input.length < 2 || input.at(-2) !== 13 || input.at(-1) !== 10)
    throw new NoninError("format");
  let text = "";
  for (let i = 0; i < input.length - 2; i++) {
    const n = input[i];
    if (n !== 9 && (n < 32 || n > 126)) throw new NoninError("format");
    text += String.fromCharCode(n);
  }
  const base = {
    model: selectedModel,
    raw: Uint8Array.from(input),
    text,
    integrity: "ascii-crlf-only-no-checksum"
  };
  if (!text.trimStart().startsWith("SPO2=")) return { ...base, kind: "text" };
  const match = /^[ \t]*SPO2=(.*?)[ \t]+HR=(.*?)[ \t]*(\*)?[ \t]*$/.exec(text);
  if (!match || [match[1], match[2]].some(
    (v) => v.trim().length > 3 || /[\s*=]/.test(v.trim())
  ))
    throw new NoninError("format");
  return {
    ...base,
    kind: "reading",
    oxygenSaturation: quantity(match[1], "%", 0, 100),
    pulseRate: quantity(match[2], "beats/min", 18, 321),
    eventMarker: match[3] !== void 0,
    nominalRecordRateHz: 1
  };
}
function createNonin7500Decoder(selectedModel, options = {}) {
  model(selectedModel);
  const max = noninInteger(options.maxLineBytes ?? 256, 32, 4096), assembly = new Uint8Array(max);
  let used = 0, received = 0, accepted = 0, readings = 0, texts = 0, errors = 0, terminal, feeding = false;
  return Object.freeze({
    stats: () => ({
      receivedBytes: received,
      acceptedPackets: accepted,
      acceptedLines: accepted,
      readingLines: readings,
      textLines: texts,
      framingErrors: errors,
      checksumErrors: 0,
      discardedBytes: 0,
      discardedPackets: 0,
      pendingBytes: used
    }),
    feed(input, emit) {
      if (terminal) throw terminal;
      if (feeding) throw new NoninError("busy");
      ownedBytes(input, 1048576);
      if (typeof emit !== "function") throw new NoninError("input");
      feeding = true;
      try {
        for (let i = 0; i < input.length; i++) {
          if (used === max) throw new NoninError("capacity");
          const byte = input[i];
          received++;
          assembly[used++] = byte;
          if (byte === 10) {
            const line = decodeNonin7500Line(
              selectedModel,
              assembly.subarray(0, used),
              max
            );
            used = 0;
            accepted++;
            line.kind === "reading" ? readings++ : texts++;
            if (emit(line) === false) return i + 1;
          } else if (byte !== 13 && byte !== 9 && (byte < 32 || byte > 126) || used > 1 && assembly[used - 2] === 13)
            throw new NoninError("format");
        }
        return input.length;
      } catch (e) {
        terminal = e instanceof NoninError ? e : new NoninError("transport");
        if (terminal.code === "format" || terminal.code === "capacity")
          errors++;
        throw terminal;
      } finally {
        feeding = false;
      }
    }
  });
}
async function connectNonin7500(input) {
  const o = { ...input };
  return openByteSession2(
    o,
    createNonin7500Decoder(o.model, o),
    (packet2, meta) => ({
      ...meta,
      packet: packet2,
      clock: "host-receipt-no-device-clock",
      lossDetection: "ascii-crlf-only-no-sample-counter"
    }),
    32,
    NoninError
  );
}
function nonin7500Events(batch) {
  const events = batch.packet.kind === "reading" && batch.packet.eventMarker ? [
    {
      clock: {
        kind: "sample",
        index: batch.receivedPacketIndex,
        clockId: JSON.stringify([
          batch.source.connectionId,
          batch.source.deviceId
        ]) + ":received-line-order"
      },
      code: { system: "nonin:7500:serial", value: "event-marker" }
    }
  ] : [];
  return { data: { events }, raw: [batch], done: false };
}
function nonin7500Device(selectedModel, input) {
  model(selectedModel);
  const o = { ...input, source: createSource(input.source) }, read = (c) => c.read();
  return pullDevice({
    id: "nonin:" + selectedModel + ":ascii",
    transport: "nonin-ascii",
    routes: {
      heartRate: {
        read,
        select: (b) => b.packet.kind === "reading" ? b.packet.pulseRate : void 0
      },
      oxygenSaturation: {
        read,
        select: (b) => b.packet.kind === "reading" ? b.packet.oxygenSaturation : void 0
      },
      events: {
        read,
        select: (b) => {
          const events = nonin7500Events(b).data.events;
          return events.length ? events : void 0;
        }
      }
    },
    connect(setup, signal) {
      if (!setup || typeof setup !== "object" || Object.keys(setup).length)
        throw new NoninError("ownership");
      return connectNonin7500({ ...o, model: selectedModel, signal });
    }
  });
}
export {
  NoninError,
  connectNonin,
  connectNonin7500,
  createNonin7500Decoder,
  createNoninDecoder,
  decodeNonin7500Line,
  decodeNoninPacket,
  nonin7500Device,
  nonin7500Events,
  noninDevice
};
