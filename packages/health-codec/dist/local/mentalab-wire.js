// src/integrations/mentalab/wire/types.ts
var MentalabWireError = class extends Error {
  constructor(code) {
    super("Mentalab wire " + code);
    this.code = code;
    this.name = "MentalabWireError";
  }
  code;
};

// src/integrations/mentalab/wire/codec.ts
function mwObject(v) {
  if (!v || typeof v !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(v)))
    throw new MentalabWireError("input");
  const out = /* @__PURE__ */ Object.create(null);
  for (const k of Reflect.ownKeys(v)) {
    if (typeof k !== "string" || ["__proto__", "constructor", "prototype"].includes(k))
      throw new MentalabWireError("input");
    const d = Object.getOwnPropertyDescriptor(v, k);
    if (!d.enumerable || !("value" in d) || d.value === void 0)
      throw new MentalabWireError("input");
    out[k] = d.value;
  }
  return out;
}
function mwInteger(n, min, max) {
  if (typeof n !== "number" || !Number.isSafeInteger(n) || n < min || n > max)
    throw new MentalabWireError("input");
  return n;
}
function mwBytes(value) {
  if (!(value instanceof Uint8Array) || ["buffer", "byteOffset", "byteLength", "length"].some(
    (k) => Object.hasOwn(value, k)
  ))
    throw new MentalabWireError("input");
  const p = Object.getPrototypeOf(Uint8Array.prototype), get = (k) => Object.getOwnPropertyDescriptor(p, k).get.call(value), buffer = get("buffer");
  if (!(buffer instanceof ArrayBuffer) || Object.getPrototypeOf(buffer) !== ArrayBuffer.prototype || Object.hasOwn(buffer, "byteLength"))
    throw new MentalabWireError("input");
  try {
    return new Uint8Array(buffer, get("byteOffset"), get("byteLength"));
  } catch {
    throw new MentalabWireError("input");
  }
}
function mentalabWireConfig(input) {
  const v = mwObject(input);
  if (Object.keys(v).some(
    (k) => !["profile", "timestampBytes", "maxPayloadBytes"].includes(k)
  ) || v.profile !== "explorepy-e0263d7" || ![4, 8].includes(v.timestampBytes))
    throw new MentalabWireError("input");
  return {
    profile: "explorepy-e0263d7",
    timestampBytes: v.timestampBytes,
    maxPayloadBytes: mwInteger(v.maxPayloadBytes ?? 550, 12, 550)
  };
}
function utf8(v) {
  try {
    return {
      text: new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
        v
      ),
      utf8: "valid"
    };
  } catch {
    return { text: null, utf8: "invalid" };
  }
}
var mentalabExgLayouts = {
  62: [8, 16, "little", 4.5],
  144: [4, 33, "little", 2.4],
  146: [8, 16, "little", 2.4],
  148: [32, 4, "little", 2.4],
  150: [8, 16, "little", 2.4],
  151: [8, 1, "big", 2.4],
  152: [32, 1, "big", 2.4],
  153: [16, 1, "big", 2.4],
  208: [4, 33, "little", 2.4],
  210: [8, 16, "little", 2.4]
};
function mwFrameLength(input, offset, c) {
  const header = 4 + c.timestampBytes;
  if (input.length - offset < header) throw new MentalabWireError("format");
  const length = input[offset + 2] | input[offset + 3] << 8;
  if (length < c.timestampBytes + 4 || length > c.maxPayloadBytes)
    throw new MentalabWireError("format");
  const size = length + 4;
  if (size > input.length - offset) throw new MentalabWireError("format");
  const sentinel = input[offset] === 27 ? 255 : null;
  for (let i = 0; i < 4; i++)
    if (input[offset + size - 4 + i] !== (sentinel ?? [175, 190, 173, 222][i]))
      throw new MentalabWireError("format");
  return size;
}
function decodeMentalabPacket(input, options) {
  const c = mentalabWireConfig(options), b = mwBytes(input), size = mwFrameLength(b, 0, c);
  if (size !== b.length) throw new MentalabWireError("format");
  const raw = b.slice(), id = raw[0], body = raw.subarray(4 + c.timestampBytes, raw.length - 4), v = new DataView(body.buffer, body.byteOffset, body.byteLength), len = (n) => {
    if (body.length !== n) throw new MentalabWireError("format");
  }, min = (n) => {
    if (body.length < n) throw new MentalabWireError("format");
  };
  const head = new DataView(raw.buffer), ticks = c.timestampBytes === 4 ? BigInt(head.getUint32(4, true)) : head.getBigUint64(4, true);
  const base = {
    profile: c.profile,
    timestampBytes: c.timestampBytes,
    counter: raw[1],
    declaredPayloadBytes: head.getUint16(2, true),
    clock: {
      ticks,
      tickRateHz: 1e5,
      clockId: "mentalab-device-ticks",
      mapping: "unresolved-device-clock"
    },
    raw,
    body,
    trailer: raw.subarray(raw.length - 4),
    integrity: "constant-trailer-only"
  };
  const packet = (kind, data) => ({ ...base, id, kind, data });
  if (Object.hasOwn(mentalabExgLayouts, id)) {
    const [channelCount, sampleCount, byteOrder, referenceVolts] = mentalabExgLayouts[id], ble = byteOrder === "big", lanes = channelCount + (ble ? 0 : 1);
    len(lanes * sampleCount * 3);
    const wireCounts = new Int32Array(lanes * sampleCount);
    for (let i = 0; i < wireCounts.length; i++) {
      const p = i * 3;
      let n = ble ? body[p] << 16 | body[p + 1] << 8 | body[p + 2] : body[p] | body[p + 1] << 8 | body[p + 2] << 16;
      if (n & 8388608) n -= 16777216;
      wireCounts[i] = n;
    }
    const counts = Array.from(
      { length: channelCount },
      () => new Int32Array(sampleCount)
    ), microvolts = Array.from(
      { length: channelCount },
      () => new Float64Array(sampleCount)
    );
    const status = ble ? null : {
      words: new Int32Array(sampleCount),
      ads: new Uint8Array(sampleCount),
      reserved: new Uint8Array(sampleCount),
      rateExponent: new Uint8Array(sampleCount),
      sampleRateHz: new Float64Array(sampleCount)
    };
    for (let sample = 0; sample < sampleCount; sample++) {
      if (status) {
        const word = wireCounts[sample * lanes];
        status.words[sample] = word;
        status.ads[sample] = word & 255;
        status.reserved[sample] = word >>> 8 & 255;
        status.rateExponent[sample] = word >>> 16 & 255;
        status.sampleRateHz[sample] = Math.trunc(
          16e3 / 2 ** status.rateExponent[sample]
        );
      }
      for (let ch = 0; ch < channelCount; ch++) {
        const index = ble ? (ch & ~7) + (7 - (ch & 7)) : ch + 1, n = wireCounts[sample * lanes + index];
        counts[ch][sample] = n;
        microvolts[ch][sample] = n * referenceVolts / (8388607 * 6) * 1e6;
      }
    }
    return packet("exg", {
      channelCount,
      sampleCount,
      byteOrder,
      referenceVolts,
      gain: 6,
      wireCounts,
      counts,
      microvolts,
      status
    });
  }
  if (id === 13 || id === 14) {
    len(id === 13 ? 18 : 34);
    const counts = new Int16Array(9);
    for (let i = 0; i < 9; i++) counts[i] = v.getInt16(i * 2, true);
    const axis = (start, scale, flip = false) => [
      counts[start] * scale * (flip ? -1 : 1),
      counts[start + 1] * scale,
      counts[start + 2] * scale
    ];
    let quaternion = null;
    if (id === 14) {
      quaternion = new Float32Array(4);
      for (let i = 0; i < 4; i++)
        quaternion[i] = v.getFloat32(18 + i * 4, true);
    }
    return packet("orientation", {
      counts,
      accelerometer: { values: axis(0, id === 13 ? 0.061 : 0.122), unit: "mg" },
      gyroscope: { values: axis(3, id === 13 ? 8.75 : 70), unit: "mdps" },
      magnetometer: { values: axis(6, 1.52, true), unit: "mgauss" },
      quaternion
    });
  }
  if (id === 19) {
    len(5);
    const lightCounts = v.getUint16(1, true), batteryCounts = v.getUint16(3, true), batteryVolts = 16.8 / 6.8 * (1.8 / 2457) * batteryCounts;
    return packet("environment", {
      temperature: body[0],
      lightCounts,
      lightLux: 1e3 / 4095 * lightCounts,
      batteryCounts,
      batteryVolts,
      estimatedBatteryPercent: Math.max(
        0,
        Math.min(Math.trunc((batteryVolts - 3.45) / (4.1 - 3.45) * 100), 100)
      )
    });
  }
  if (id === 27) {
    len(8);
    return packet("timestamp", { hostTimestampWord: v.getBigUint64(0, true) });
  }
  if (id === 111) {
    len(0);
    return packet("disconnect", null);
  }
  if (id >= 96 && id <= 100) {
    const extended = id !== 96, ble = id >= 98, offset = extended ? 16 : 0;
    min(ble ? 22 : extended ? 21 : 4);
    const word = v.getUint16(offset, true), rate = body[offset + 2], mask = body[offset + 3], board = extended ? body.subarray(0, 15) : null, text = board ? utf8(board) : null, speed = ble ? body[21] : null;
    return packet("info", {
      firmwareWord: word,
      firmwareVersionText: String(word).split("").join("."),
      sampleRateExponent: rate,
      sampleRateHz: Math.trunc(16e3 / 2 ** rate),
      adcMaskByte: mask,
      adcMaskMsbFirst: Array.from(
        { length: 8 },
        (_, i) => mask >> 7 - i & 1
      ),
      boardIdBytes: board,
      boardId: text?.text ?? null,
      boardIdUtf8: text?.utf8 ?? "absent",
      reservedByte: extended ? body[15] : null,
      memoryFlag: extended ? body[20] : null,
      speedInfoByte: speed,
      maxOnlineSampleRateHz: speed === null ? null : 250 * 2 ** (6 - (speed & 15)),
      maxOfflineSampleRateHz: speed === null ? null : 250 * 2 ** (6 - (speed >>> 4)),
      impedanceMode: ble && body[20] === 3,
      hypersync: id === 99 || id === 100,
      timeCommand: id === 100,
      extension: body.subarray(ble ? 22 : extended ? 21 : 4)
    });
  }
  if (id === 192) {
    min(1);
    return packet("ack", { opcode: body[0], extension: body.subarray(1) });
  }
  if (id === 193) {
    min(6);
    return packet("command-status", {
      opcode: body[0],
      status: body[5],
      reserved: body.subarray(1, 5),
      extension: body.subarray(6)
    });
  }
  if (id === 195 || id === 196 || id === 197) {
    if (!body.length || body.length % 4) throw new MentalabWireError("format");
    const pairs = body.length / 4, multiplier = id === 195 ? 1e-3 : 0.01, rawPairs = Array.from({ length: pairs }, (_, i) => ({
      slopeWord: v.getUint16(i * 4, true),
      offsetWord: v.getUint16(i * 4 + 2, true)
    })), slopes = Float64Array.from(rawPairs, (p) => p.slopeWord * 10), offsets = Float64Array.from(rawPairs, (p) => p.offsetWord * multiplier);
    return packet("calibration", {
      rawPairs,
      slopes,
      offsets,
      offsetMultiplier: multiplier,
      sourceFourChannelExpansion: {
        slopes: Float64Array.from(
          { length: 4 },
          (_, i) => slopes[i < pairs ? i : 0]
        ),
        offsets: Float64Array.from(
          { length: 4 },
          (_, i) => offsets[i < pairs ? i : 0]
        )
      }
    });
  }
  if (id === 194) {
    len(2);
    return packet("button", { code: v.getUint16(0, true) });
  }
  if (id === 177 || id === 178) {
    len(8);
    return packet("trigger", {
      direction: id === 178 ? "in" : "out",
      code: v.getUint16(4, true),
      addressWord: v.getUint16(6, true),
      prefix: body.subarray(0, 4)
    });
  }
  if (id === 199) {
    return packet("version", { bytes: body, ...utf8(body) });
  }
  return packet("opaque", { bytes: body });
}
function createMentalabPacketDecoder(options) {
  const c = mentalabWireConfig(options), buffer = new Uint8Array(c.maxPayloadBytes + 4);
  let used = 0, need = 4, receivedBytes = 0, acceptedPackets = 0, feeding = false, finished = false, failed = false;
  const stats = () => ({
    receivedBytes,
    acceptedPackets,
    pendingBytes: used,
    failed
  });
  return Object.freeze({
    stats,
    finish() {
      if (feeding) throw new MentalabWireError("busy");
      if (failed) throw new MentalabWireError("format");
      if (used) {
        failed = true;
        throw new MentalabWireError("format");
      }
      finished = true;
    },
    feed(input, emit) {
      if (feeding) throw new MentalabWireError("busy");
      if (finished) throw new MentalabWireError("closed");
      if (failed) throw new MentalabWireError("format");
      const b = mwBytes(input);
      if (typeof emit !== "function") throw new MentalabWireError("input");
      feeding = true;
      let offset = 0;
      try {
        while (offset < b.length) {
          const n = Math.min(need - used, b.length - offset);
          buffer.set(b.subarray(offset, offset + n), used);
          used += n;
          offset += n;
          receivedBytes += n;
          if (used === 4 && need === 4) {
            const length = buffer[2] | buffer[3] << 8;
            if (length < c.timestampBytes + 4 || length > c.maxPayloadBytes)
              throw new MentalabWireError("format");
            need = 4 + length;
          }
          if (used === need) {
            const packet = decodeMentalabPacket(buffer.subarray(0, need), c);
            used = 0;
            need = 4;
            acceptedPackets++;
            const result = emit(packet);
            if (result !== void 0 && typeof result !== "boolean") {
              void Promise.resolve(result).catch(() => {
              });
              throw new MentalabWireError("input");
            }
            if (result === false) break;
          }
        }
        return offset;
      } catch (e) {
        failed = true;
        throw e instanceof MentalabWireError ? e : new MentalabWireError("transport");
      } finally {
        feeding = false;
      }
    }
  });
}

// src/integrations/mentalab/wire/client.ts
import { openByteSession } from "./byte-session.js";

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/mentalab/wire/client.ts
function mwSource(v) {
  const s = mwObject(v);
  if (Object.keys(s).length !== 4 || ["targetUserId", "connectionId", "deviceId", "transport"].some(
    (k) => typeof s[k] !== "string" || !s[k].trim() || s[k].length > 256 || s[k].includes("\0")
  ))
    throw new MentalabWireError("input");
  return createSource(s);
}
function mwWireConfig(v) {
  return mentalabWireConfig({
    profile: v.profile,
    timestampBytes: v.timestampBytes,
    ...v.maxPayloadBytes === void 0 ? {} : { maxPayloadBytes: v.maxPayloadBytes }
  });
}
async function connectMentalabWire(input) {
  const v = mwObject(input);
  if (Object.keys(v).some(
    (k) => ![
      "source",
      "openPort",
      "signal",
      "timeoutMs",
      "closeTimeoutMs",
      "maxChunkBytes",
      "profile",
      "timestampBytes",
      "maxPayloadBytes"
    ].includes(k)
  ))
    throw new MentalabWireError("input");
  const c = mwWireConfig(v), source = mwSource(v.source);
  if (v.signal !== void 0 && !(v.signal instanceof AbortSignal))
    throw new MentalabWireError("input");
  let latestInfo = null;
  const native = await openByteSession(
    { ...v, source },
    createMentalabPacketDecoder(c),
    (packet, meta) => {
      if (packet.kind === "info") latestInfo = structuredClone(packet.data);
      return { ...meta, packet, done: false };
    },
    1,
    MentalabWireError
  );
  return Object.freeze({
    source,
    get closed() {
      return native.closed;
    },
    read: native.read,
    stats: native.stats,
    close: native.close,
    metadata: () => ({
      profile: c.profile,
      timestampBytes: c.timestampBytes,
      acquisition: "host-byte-feed",
      latestInfo: latestInfo ? structuredClone(latestInfo) : null
    })
  });
}

// src/integrations/mentalab/wire/recording.ts
function openMentalabRecording(input) {
  const v = mwObject(input);
  if (Object.keys(v).some(
    (k) => ![
      "source",
      "bytes",
      "signal",
      "maxRecordingBytes",
      "maxPackets",
      "profile",
      "timestampBytes",
      "maxPayloadBytes"
    ].includes(k)
  ))
    throw new MentalabWireError("input");
  const config = mwWireConfig(v), source = mwSource(v.source), inputBytes = mwBytes(v.bytes), limit = mwInteger(v.maxRecordingBytes ?? 8388608, 1, 67108864), maxPackets = mwInteger(v.maxPackets ?? 65536, 1, 65536);
  if (!inputBytes.length || inputBytes.length > limit)
    throw new MentalabWireError("capacity");
  const signal = v.signal;
  if (signal !== void 0 && !(signal instanceof AbortSignal))
    throw new MentalabWireError("input");
  if (signal?.aborted) throw new MentalabWireError("aborted");
  let bytes = inputBytes.slice(), offset = 0, index = 0, receivedBytes = 0, failed = false, closed = false, busy = false, latestInfo = null;
  const boundaries = [];
  for (let at = 0; at < bytes.length; ) {
    if (boundaries.length >= maxPackets)
      throw new MentalabWireError("capacity");
    const n = mwFrameLength(bytes, at, config);
    at += n;
    boundaries.push(at);
  }
  const stats = () => ({
    receivedBytes,
    acceptedPackets: index,
    pendingBytes: 0,
    failed
  });
  const close = async () => {
    closed = true;
    bytes = null;
    signal?.removeEventListener("abort", abort);
    return {
      forced: false,
      portClosed: true,
      partialBytes: 0,
      nativeAcquisitionStopped: false
    };
  };
  const abort = () => {
    void close();
  };
  signal?.addEventListener("abort", abort, { once: true });
  return Object.freeze({
    source,
    get closed() {
      return closed;
    },
    stats,
    close,
    metadata: () => ({
      profile: config.profile,
      timestampBytes: config.timestampBytes,
      acquisition: "recording",
      latestInfo: latestInfo ? structuredClone(latestInfo) : null
    }),
    async read() {
      if (closed)
        throw new MentalabWireError(signal?.aborted ? "aborted" : "closed");
      if (busy) throw new MentalabWireError("busy");
      busy = true;
      try {
        if (index === boundaries.length)
          return {
            source,
            packet: null,
            done: true,
            receivedTimeMs: null,
            receivedPacketIndex: index,
            diagnostics: stats()
          };
        const end = boundaries[index], packet = decodeMentalabPacket(bytes.subarray(offset, end), config);
        offset = end;
        receivedBytes = end;
        if (packet.kind === "info") latestInfo = structuredClone(packet.data);
        const receivedPacketIndex = index++;
        return {
          source,
          packet,
          done: index === boundaries.length,
          receivedTimeMs: null,
          receivedPacketIndex,
          diagnostics: stats()
        };
      } catch (e) {
        failed = true;
        await close();
        throw e;
      } finally {
        busy = false;
      }
    }
  });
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

// src/integrations/mentalab/wire/device.ts
function validateMentalabWireSelection(input) {
  const s = mwObject(input);
  if (Object.keys(s).some(
    (k) => ![
      "exgPacketId",
      "eeg",
      "emg",
      "ecg",
      "eog",
      "motion",
      "environment",
      "events"
    ].includes(k)
  ))
    throw new MentalabWireError("input");
  const id = s.exgPacketId;
  if (id !== void 0 && (typeof id !== "number" || !Number.isSafeInteger(id) || !Object.hasOwn(mentalabExgLayouts, id)))
    throw new MentalabWireError("input");
  for (const k of ["motion", "environment", "events"])
    if (s[k] !== void 0 && s[k] !== true)
      throw new MentalabWireError("input");
  for (const k of ["eeg", "emg", "ecg", "eog"])
    if (s[k] !== void 0) {
      const list = s[k];
      if (id === void 0 || !Array.isArray(list) || Object.getPrototypeOf(list) !== Array.prototype || !list.length || list.length > 32 || Reflect.ownKeys(list).length !== list.length + 1)
        throw new MentalabWireError("input");
      const max = mentalabExgLayouts[id][0], seen = /* @__PURE__ */ new Set();
      for (let i = 0; i < list.length; i++) {
        const d = Object.getOwnPropertyDescriptor(list, String(i));
        if (!d || !("value" in d)) throw new MentalabWireError("input");
        const n = mwInteger(d.value, 0, max - 1);
        if (seen.has(n)) throw new MentalabWireError("input");
        seen.add(n);
      }
      s[k] = list.slice();
    }
  return s;
}
function mentalabPacketDevice(selection, open, id, transport) {
  const s = validateMentalabWireSelection(selection);
  const routes = {
    profile: {
      readerKey: "profile",
      read: async (c) => ({
        profile: c.metadata()
      }),
      select: (r) => "profile" in r ? r.profile : void 0
    }
  }, read = (c) => c.read();
  for (const key of ["eeg", "emg", "ecg", "eog"])
    if (s[key])
      routes[key] = {
        read,
        select: (r) => {
          if ("profile" in r || r.packet?.kind !== "exg" || r.packet.id !== s.exgPacketId)
            return;
          const p = r.packet;
          return {
            channels: s[key].map((i) => p.data.microvolts[i]),
            counts: s[key].map((i) => p.data.counts[i]),
            channelIndices: s[key],
            unit: "uV",
            clock: p.clock,
            sampleCount: p.data.sampleCount,
            status: p.data.status
          };
        }
      };
  if (s.motion)
    for (const key of ["accelerometer", "gyroscope", "magnetometer"])
      routes[key] = {
        read,
        select: (r) => "profile" in r || r.packet?.kind !== "orientation" ? void 0 : { clock: r.packet.clock, motion: r.packet.data, axis: key }
      };
  if (s.environment) {
    routes.activity = {
      read,
      select: (r) => "profile" in r || r.packet?.kind !== "environment" ? void 0 : r.packet.data
    };
    routes.temperature = {
      read,
      select: (r) => "profile" in r || r.packet?.kind !== "environment" ? void 0 : {
        value: r.packet.data.temperature,
        unit: "device-native",
        clock: r.packet.clock
      }
    };
  }
  if (s.events)
    routes.events = {
      read,
      select: (r) => {
        if ("profile" in r) return;
        const p = r.packet;
        if (!p)
          return r.done ? { data: { events: [] }, raw: [], done: true } : void 0;
        if (p.kind !== "button" && p.kind !== "trigger") return;
        const system = p.kind === "button" ? "mentalab-wire:button" : "mentalab-wire:trigger-" + p.data.direction;
        return {
          data: {
            events: [
              {
                clock: {
                  kind: "device",
                  value: p.clock.ticks,
                  unit: "1/100000s",
                  clockId: p.clock.clockId
                },
                code: { system, value: p.data.code }
              }
            ]
          },
          raw: [p],
          done: r.done
        };
      }
    };
  return pullDevice({
    id,
    transport,
    routes,
    isDone: (r) => "profile" in r ? false : r.done,
    connect: (setup, signal) => {
      if (setup !== void 0 && Reflect.ownKeys(mwObject(setup)).length)
        throw new MentalabWireError("ownership");
      return open(signal);
    }
  });
}
function device(selection, input, recording) {
  const options = mwObject(input);
  if ("signal" in options) throw new MentalabWireError("input");
  mwWireConfig(options);
  options.source = mwSource(options.source);
  return mentalabPacketDevice(
    selection,
    (signal) => recording ? openMentalabRecording({
      ...options,
      signal
    }) : connectMentalabWire({
      ...options,
      signal
    }),
    "mentalab:wire:" + (recording ? "recording" : "host-feed"),
    recording ? "file" : "native"
  );
}
function mentalabWireDevice(selection, options) {
  return device(selection, options, false);
}
function mentalabRecordingDevice(selection, options) {
  return device(selection, options, true);
}

// src/integrations/mentalab/wire/native.ts
import {
  openByteSession as openByteSession2,
  runByteSessionIo
} from "./byte-session.js";

// src/integrations/mentalab/wire/native-config.ts
var controls = [
  "samplingRate",
  "impedance",
  "testSignal",
  "formatMemory",
  "resetSettings"
];
function mentalabNativeConfig(input) {
  const v = mwObject(input), allowed = [
    "profile",
    "timestampBytes",
    "maxPayloadBytes",
    "source",
    "transport",
    "expectedInfo",
    "controls",
    "maxQueuedPackets",
    "maxQueuedBytes",
    "commandTimeoutMs",
    "commandTimeNs",
    "timeoutMs",
    "closeTimeoutMs",
    "maxChunkBytes",
    "signal"
  ];
  if (Object.keys(v).some((k) => !allowed.includes(k)))
    throw new MentalabWireError("input");
  const wire = mwWireConfig(v), source = mwSource(v.source), t = mwObject(v.transport), kind = t.kind;
  const keys = kind === "bluetooth" ? ["kind", "device", "expectedDeviceId"] : kind === "usb" ? ["kind", "port"] : ["kind", "protocol", "openPort"];
  if (!["bluetooth", "usb", "host"].includes(kind) || Object.keys(t).length !== keys.length || Object.keys(t).some((k) => !keys.includes(k)))
    throw new MentalabWireError("input");
  if (kind === "bluetooth" && (typeof t.expectedDeviceId !== "string" || !t.expectedDeviceId.length || t.expectedDeviceId.length > 256 || !t.device))
    throw new MentalabWireError("input");
  if (kind === "usb" && (!t.port || typeof t.port.getInfo !== "function"))
    throw new MentalabWireError("input");
  if (kind === "host" && (!["ble", "usb"].includes(t.protocol) || typeof t.openPort !== "function"))
    throw new MentalabWireError("input");
  const grants = v.controls ?? [];
  if (!Array.isArray(grants) || grants.length > 5 || Reflect.ownKeys(grants).length !== grants.length + 1)
    throw new MentalabWireError("input");
  const seen = /* @__PURE__ */ new Set();
  for (let i = 0; i < grants.length; i++) {
    const d = Object.getOwnPropertyDescriptor(grants, String(i));
    if (!d || !("value" in d) || !controls.includes(d.value) || seen.has(d.value))
      throw new MentalabWireError("input");
    seen.add(d.value);
  }
  let expectedInfo;
  if (v.expectedInfo !== void 0) {
    const p = mwObject(v.expectedInfo);
    if (Object.keys(p).some(
      (k) => !["id", "firmwareWord", "boardId"].includes(k)
    ) || !Object.keys(p).length)
      throw new MentalabWireError("input");
    if (p.id !== void 0 && ![96, 97, 98, 99, 100].includes(p.id))
      throw new MentalabWireError("input");
    if (p.firmwareWord !== void 0) mwInteger(p.firmwareWord, 0, 65535);
    if (p.boardId !== void 0 && (typeof p.boardId !== "string" || p.boardId.length > 256))
      throw new MentalabWireError("input");
    expectedInfo = p;
  }
  if (v.commandTimeNs !== void 0 && typeof v.commandTimeNs !== "function" || v.signal !== void 0 && !(v.signal instanceof AbortSignal))
    throw new MentalabWireError("input");
  const limits = {
    maxQueuedPackets: mwInteger(v.maxQueuedPackets ?? 512, 1, 65536),
    maxQueuedBytes: mwInteger(v.maxQueuedBytes ?? 8388608, 1024, 67108864),
    commandTimeoutMs: mwInteger(v.commandTimeoutMs ?? 5e3, 1, 12e4),
    timeoutMs: mwInteger(v.timeoutMs ?? 15e3, 1, 3e5),
    closeTimeoutMs: mwInteger(v.closeTimeoutMs ?? 2e3, 1, 3e4),
    maxChunkBytes: mwInteger(v.maxChunkBytes ?? 65536, 1, 1048576)
  };
  return {
    wire,
    source,
    transport: t,
    controls: [...seen],
    expectedInfo,
    commandTimeNs: v.commandTimeNs ?? (() => BigInt(Date.now()) * 1000000n),
    signal: v.signal,
    limits,
    protocol: kind === "usb" || kind === "host" && t.protocol === "usb" ? "usb" : "ble",
    acquisition: kind === "host" ? "host-native" : kind
  };
}

// src/integrations/mentalab/wire/native-port.ts
import { openCommandGatt } from "./command-gatt.js";
import { openSerialBytePort } from "./serial-port.js";
var service = "fffe0001-b5a3-f393-e0a9-e50e24dcca9e";
var command = "fffe0002-b5a3-f393-e0a9-e50e24dcca9e";
var response = "fffe0003-b5a3-f393-e0a9-e50e24dcca9e";
function mentalabBluetoothRequest() {
  return { filters: [{ namePrefix: "Explore_" }], optionalServices: [service] };
}
function mentalabUsbRequest() {
  return { filters: [{ usbVendorId: 1155, usbProductId: 22336 }] };
}
function mentalabFifo(maxCount, maxBytes) {
  const slots = new Array(maxCount);
  let head = 0, size = 0, bytes = 0, peakCount = 0, peakBytes = 0;
  return {
    get size() {
      return size;
    },
    get bytes() {
      return bytes;
    },
    get peakCount() {
      return peakCount;
    },
    get peakBytes() {
      return peakBytes;
    },
    push(value, cost) {
      if (size === maxCount || cost > maxBytes - bytes)
        throw new MentalabWireError("capacity");
      slots[(head + size++) % maxCount] = { value, bytes: cost };
      bytes += cost;
      peakCount = Math.max(size, peakCount);
      peakBytes = Math.max(bytes, peakBytes);
    },
    shift() {
      if (!size) return null;
      const item = slots[head];
      slots[head] = void 0;
      head = (head + 1) % maxCount;
      size--;
      bytes -= item.bytes;
      return item.value;
    },
    clear() {
      const out = { count: size, bytes };
      slots.fill(void 0);
      head = 0;
      size = 0;
      bytes = 0;
      return out;
    }
  };
}
async function openMentalabNativePort(options, signal) {
  const t = options.transport;
  if (t.kind === "host") return t.openPort(signal);
  if (t.kind === "usb") {
    let info;
    try {
      info = t.port.getInfo();
    } catch {
      throw new MentalabWireError("ownership");
    }
    if (info.usbVendorId !== 1155 || info.usbProductId !== 22336)
      throw new MentalabWireError("ownership");
    return openSerialBytePort(t.port, {
      baudRate: 115200,
      dataBits: 8,
      stopBits: 1,
      parity: "none",
      flowControl: "none",
      signal,
      timeoutMs: options.timeoutMs,
      closeTimeoutMs: options.closeTimeoutMs
    });
  }
  const fifo = mentalabFifo(
    64,
    262144
  );
  let closed = false, terminal, waiting, closing;
  const reject = (e) => {
    terminal ??= e instanceof MentalabWireError ? e : new MentalabWireError("transport");
    waiting?.reject(terminal);
    waiting = void 0;
    void close();
  };
  const link = openCommandGatt(
    {
      device: t.device,
      expectedDeviceId: t.expectedDeviceId,
      protocol: {
        service,
        command,
        response,
        maxWriteBytes: 20,
        maxNotifyBytes: 65536
      },
      Error: MentalabWireError
    },
    signal,
    reject
  );
  const ready = link.ready.then(
    () => link.subscribe((input, time) => {
      try {
        const bytes = mwBytes(input);
        if (!bytes.length || bytes.length > 65536)
          throw new MentalabWireError("capacity");
        const item = { bytes, receivedTimeMs: time ?? performance.now() };
        if (waiting) {
          const w = waiting;
          waiting = void 0;
          w.resolve(item);
        } else fifo.push(item, bytes.byteLength);
      } catch (e) {
        reject(e);
      }
    })
  );
  void ready.catch(reject);
  function close() {
    if (closing) return closing;
    closed = true;
    waiting?.reject(terminal ?? new MentalabWireError("closed"));
    waiting = void 0;
    fifo.clear();
    return closing = link.close();
  }
  return {
    ready,
    get closed() {
      return closed || link.closed;
    },
    close,
    write: (bytes) => link.write(bytes),
    async read() {
      await ready;
      if (closed) throw terminal ?? new MentalabWireError("closed");
      if (waiting) throw new MentalabWireError("busy");
      const item = fifo.shift();
      if (item) return item;
      return new Promise((resolve, reject2) => {
        waiting = { resolve, reject: reject2 };
      });
    }
  };
}

// src/integrations/mentalab/wire/commands.ts
function encodeMentalabCommand(input, commandStamp) {
  const c = mwObject(input), stamp = mwBytes(commandStamp);
  if (stamp.length !== 4) throw new MentalabWireError("input");
  const keys = c.kind === "samplingRate" ? ["kind", "sampleRateHz"] : c.kind === "impedance" ? ["kind", "enabled"] : c.kind === "testSignal" ? ["kind", "channelMask"] : ["kind"];
  if (Object.keys(c).length !== keys.length || Object.keys(c).some((k) => !keys.includes(k)))
    throw new MentalabWireError("input");
  let opcode, param;
  switch (c.kind) {
    case "samplingRate": {
      const rates = [250, 500, 1e3, 2e3, 4e3, 8e3, 16e3], index = rates.indexOf(c.sampleRateHz);
      if (index < 0) throw new MentalabWireError("input");
      opcode = 161;
      param = index + 1;
      break;
    }
    case "impedance":
      if (typeof c.enabled !== "boolean") throw new MentalabWireError("input");
      opcode = c.enabled ? 167 : 166;
      param = 0;
      break;
    case "testSignal":
      opcode = 170;
      param = mwInteger(c.channelMask, 0, 255);
      break;
    case "formatMemory":
      opcode = 163;
      param = 0;
      break;
    case "resetSettings":
      opcode = 168;
      param = 0;
      break;
    default:
      throw new MentalabWireError("input");
  }
  const bytes = Uint8Array.of(
    160,
    0,
    10,
    0,
    0,
    0,
    0,
    0,
    opcode,
    param,
    175,
    190,
    173,
    222
  );
  bytes.set(stamp, 4);
  return { command: c, opcode, bytes };
}
function mentalabCommandStamp(unixNanoseconds) {
  if (typeof unixNanoseconds !== "bigint" || unixNanoseconds < 0n || unixNanoseconds > 0xffffffffffffffffn)
    throw new MentalabWireError("input");
  const hex = unixNanoseconds.toString(16).slice(0, 8).padStart(8, "0");
  return Uint8Array.from(
    { length: 4 },
    (_, i) => parseInt(hex.slice(i * 2, i * 2 + 2), 16)
  );
}
function mentalabUsbStreamCommand(start) {
  if (typeof start !== "boolean") throw new MentalabWireError("input");
  const b = new Uint8Array(14);
  b.fill(start ? 228 : 229, 0, 10);
  b.set([175, 190, 173, 222], 10);
  return b;
}

// src/integrations/mentalab/wire/native.ts
function retained(value) {
  const seen = /* @__PURE__ */ new Set(), buffers = /* @__PURE__ */ new Set();
  let total = 0;
  function walk(v) {
    if (typeof v === "string") {
      total += v.length * 2 + 16;
      return;
    }
    if (!v || typeof v !== "object") {
      total += 8;
      return;
    }
    if (seen.has(v)) return;
    seen.add(v);
    total += 32;
    if (ArrayBuffer.isView(v)) {
      const buffer = v.buffer;
      if (!buffers.has(buffer)) {
        buffers.add(buffer);
        total += buffer.byteLength;
      }
      return;
    }
    for (const [key, item] of Object.entries(v)) {
      total += key.length * 2 + 16;
      walk(item);
    }
  }
  walk(value);
  return total;
}
async function connectMentalabNative(input) {
  const c = mentalabNativeConfig(input), decoder = createMentalabPacketDecoder(c.wire), life = new AbortController(), fifo = mentalabFifo(
    c.limits.maxQueuedPackets,
    c.limits.maxQueuedBytes
  );
  let port, inner;
  let closed = false, terminal, closing, pump, reading = false, commandBusy = false;
  let usbStartAttempted = false, writing = false;
  async function write(bytes) {
    if (writing) throw new MentalabWireError("busy");
    writing = true;
    try {
      await port.write(bytes);
    } finally {
      writing = false;
    }
  }
  let preparing = c.protocol === "usb", discardedStartupBytes = 0, lastDiscard = performance.now(), delivered = 0, discarded = 0, discardedCost = 0, operationIndex = 0;
  let latestInfo = null, observedInfoId = null, lastCommand = null;
  const prep = c.protocol === "usb" ? {
    stopWriteCompleted: false,
    discardedBytes: 0,
    minimumSettleMs: 1e3,
    requiredQuietMs: 100,
    startWriteCompleted: false,
    deviceStoppedConfirmed: false
  } : null;
  const cancels = /* @__PURE__ */ new Set(), wake = /* @__PURE__ */ new Set();
  let resolveInfo, rejectInfo;
  const infoReady = new Promise((res, rej) => {
    resolveInfo = res;
    rejectInfo = rej;
  });
  void infoReady.catch(() => {
  });
  let tx;
  const normalize = (e) => e instanceof MentalabWireError ? e : new MentalabWireError("transport");
  const check = () => {
    if (closed) throw terminal ?? new MentalabWireError("closed");
  };
  function bounded2(fn, ms) {
    return new Promise((resolve, reject) => {
      try {
        check();
      } catch (e) {
        reject(e);
        return;
      }
      let done = false;
      const finish = (e, v) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        cancels.delete(cancel);
        e ? reject(e) : resolve(v);
      }, cancel = (e) => finish(e);
      const timer = setTimeout(() => {
        const e = new MentalabWireError("deadline");
        finish(e);
        fail(e);
      }, ms);
      cancels.add(cancel);
      Promise.resolve().then(() => {
        check();
        return fn();
      }).then(
        (v) => finish(void 0, v),
        (e) => finish(normalize(e))
      );
    });
  }
  function fail(e) {
    terminal ??= normalize(e);
    void close();
  }
  async function close() {
    if (closing) return closing;
    closed = true;
    c.signal?.removeEventListener("abort", aborted);
    rejectInfo(terminal ?? new MentalabWireError("closed"));
    tx?.reject(terminal ?? new MentalabWireError("closed"));
    for (const cancel of [...cancels])
      cancel(terminal ?? new MentalabWireError("closed"));
    for (const notify of wake) notify();
    wake.clear();
    const removed = fifo.clear();
    discarded += removed.count;
    discardedCost += removed.bytes;
    closing = (async () => {
      const start = performance.now();
      let stop = c.protocol === "usb" ? false : null;
      if (c.protocol === "usb" && port && inner && !inner.closed && !writing && usbStartAttempted) {
        let stopTimer;
        try {
          await Promise.race([
            runByteSessionIo(
              inner,
              () => write(mentalabUsbStreamCommand(false))
            ),
            new Promise(
              (_, reject) => stopTimer = setTimeout(
                () => reject(new MentalabWireError("deadline")),
                c.limits.closeTimeoutMs
              )
            )
          ]);
          stop = true;
        } catch {
        } finally {
          clearTimeout(stopTimer);
        }
      }
      life.abort();
      const remaining = Math.max(
        1,
        c.limits.closeTimeoutMs - (performance.now() - start)
      );
      let timer;
      let report;
      try {
        report = await Promise.race([
          inner?.close(),
          new Promise((resolve) => {
            timer = setTimeout(() => resolve(void 0), remaining);
          })
        ]);
      } finally {
        clearTimeout(timer);
      }
      const forced = !report || report.forced || c.protocol === "usb" && usbStartAttempted && stop !== true;
      return {
        forced,
        portClosed: report?.portClosed ?? port?.closed ?? false,
        partialBytes: report?.partialBytes ?? decoder.stats().pendingBytes,
        nativeAcquisitionStopped: false,
        usbStopWriteCompleted: stop,
        discardedPackets: discarded,
        discardedRetainedBytes: discardedCost,
        ...terminal ? { failure: { code: terminal.code } } : {}
      };
    })();
    return closing;
  }
  function aborted() {
    fail(new MentalabWireError("aborted"));
  }
  c.signal?.addEventListener("abort", aborted, { once: true });
  if (c.signal?.aborted) aborted();
  const gate = {
    stats: () => ({
      ...decoder.stats(),
      receivedBytes: decoder.stats().receivedBytes + discardedStartupBytes
    }),
    feed: (bytes, emit) => {
      if (closed) return mwBytes(bytes).length;
      if (preparing) {
        const b = mwBytes(bytes);
        discardedStartupBytes += b.length;
        lastDiscard = performance.now();
        if (prep) prep.discardedBytes = discardedStartupBytes;
        return b.length;
      }
      return decoder.feed(bytes, emit);
    }
  };
  function inspect(packet) {
    if (packet.kind === "info") {
      const pin = c.expectedInfo;
      if (pin && (pin.id !== void 0 && packet.id !== pin.id || pin.firmwareWord !== void 0 && packet.data.firmwareWord !== pin.firmwareWord || pin.boardId !== void 0 && packet.data.boardId !== pin.boardId))
        throw new MentalabWireError("ownership");
      latestInfo = structuredClone(packet.data);
      observedInfoId = packet.id;
    }
    const t = tx;
    if (!t?.eligible || packet.kind !== "ack" && packet.kind !== "command-status" || packet.data.opcode !== t.encoded.opcode)
      return;
    if (packet.kind === "ack") {
      if (!t.ack) t.ack = structuredClone(packet);
    } else {
      if (!t.ack) throw new MentalabWireError("format");
      if (!t.status) t.status = structuredClone(packet);
    }
    if (lastCommand) {
      lastCommand.ack = t.ack;
      lastCommand.status = t.status;
    }
  }
  function currentMode() {
    return observedInfoId !== null && observedInfoId >= 98 ? latestInfo?.impedanceMode ? "observed-enabled" : "observed-disabled" : "unknown";
  }
  function delay(ms) {
    return new Promise((resolve, reject) => {
      check();
      const cancel = (e) => {
        clearTimeout(timer);
        cancels.delete(cancel);
        reject(e);
      };
      const timer = setTimeout(() => {
        cancels.delete(cancel);
        resolve();
      }, ms);
      cancels.add(cancel);
    });
  }
  try {
    check();
    inner = await openByteSession2(
      {
        source: c.source,
        signal: life.signal,
        ...c.limits,
        openPort: async (signal) => {
          const p = await openMentalabNativePort(
            { ...input, source: c.source, transport: c.transport, ...c.limits },
            signal
          );
          if (!p || typeof p.write !== "function")
            throw new MentalabWireError("input");
          port = p;
          return p;
        }
      },
      gate,
      (packet, meta) => ({ ...meta, packet, done: false }),
      1,
      MentalabWireError
    );
    check();
    pump = (async () => {
      let packets = 0;
      while (!closed) {
        if (packets && packets % 128 === 0) {
          await delay(0);
          check();
        }
        const raw = await inner.read();
        if (closed) break;
        inspect(raw.packet);
        const cost = retained(raw) + 512, mode = currentMode();
        fifo.push(
          {
            ...raw,
            native: {
              transport: c.acquisition,
              protocol: c.protocol,
              retainedBytes: cost,
              impedanceMode: mode
            }
          },
          cost
        );
        if (raw.packet.kind === "info") resolveInfo();
        if (tx?.ack && tx.status) tx.resolve();
        for (const notify of wake) notify();
        wake.clear();
        packets++;
      }
    })().catch((e) => {
      if (!closed) fail(e);
    });
    if (preparing) {
      await runByteSessionIo(
        inner,
        () => write(mentalabUsbStreamCommand(false))
      );
      prep.stopWriteCompleted = true;
      const stopAt = performance.now();
      while (true) {
        const ms = Math.max(
          stopAt + 1e3 - performance.now(),
          lastDiscard + 100 - performance.now()
        );
        if (ms <= 0) break;
        await delay(ms);
      }
      preparing = false;
      await runByteSessionIo(inner, () => {
        usbStartAttempted = true;
        return write(mentalabUsbStreamCommand(true));
      });
      prep.startWriteCompleted = true;
    }
    await bounded2(() => infoReady, c.limits.timeoutMs);
    check();
  } catch (e) {
    terminal ??= normalize(e);
    await close();
    if (inner) void inner.close();
    throw terminal;
  }
  async function execute(command2) {
    check();
    if (commandBusy) throw new MentalabWireError("busy");
    const encoded = encodeMentalabCommand(command2, new Uint8Array(4));
    try {
      encoded.bytes.set(mentalabCommandStamp(c.commandTimeNs()), 4);
    } catch {
      throw new MentalabWireError("input");
    }
    commandBusy = true;
    const index = operationIndex++;
    let resolve, reject;
    const replies = new Promise((r, j) => {
      resolve = r;
      reject = j;
    });
    void replies.catch(() => {
    });
    const transaction = {
      encoded,
      index,
      eligible: false,
      ack: null,
      status: null,
      resolve,
      reject
    };
    tx = transaction;
    lastCommand = {
      command: structuredClone(encoded),
      operationIndex: index,
      state: "pending",
      ack: null,
      status: null
    };
    try {
      await bounded2(async () => {
        await runByteSessionIo(inner, () => {
          transaction.eligible = true;
          return write(encoded.bytes.slice());
        });
        await replies;
      }, c.limits.commandTimeoutMs);
      check();
      if (!transaction.ack || !transaction.status)
        throw new MentalabWireError("format");
      lastCommand.state = "replies-received";
      return {
        ...encoded,
        operationIndex: index,
        transportWriteCompleted: true,
        ack: structuredClone(transaction.ack),
        status: structuredClone(transaction.status),
        applied: "not-established"
      };
    } catch (e) {
      lastCommand.state = "failed";
      fail(e);
      throw normalize(e);
    } finally {
      if (tx === transaction) tx = void 0;
      commandBusy = false;
    }
  }
  const methods = {};
  for (const grant of c.controls) {
    if (grant === "samplingRate")
      methods.setSamplingRate = (sampleRateHz) => execute({ kind: "samplingRate", sampleRateHz });
    else if (grant === "impedance")
      methods.setImpedanceMode = (enabled) => execute({ kind: "impedance", enabled });
    else if (grant === "testSignal")
      methods.setTestSignal = (channelMask) => execute({ kind: "testSignal", channelMask });
    else if (grant === "formatMemory")
      methods.formatMemory = () => execute({ kind: "formatMemory" });
    else methods.resetSettings = () => execute({ kind: "resetSettings" });
  }
  return Object.freeze({
    source: c.source,
    get closed() {
      return closed;
    },
    get lastFailure() {
      return terminal;
    },
    close,
    stats: () => ({
      ...gate.stats(),
      failed: !!terminal || gate.stats().failed,
      queuedPackets: fifo.size,
      queuedBytes: fifo.bytes,
      peakQueuedPackets: fifo.peakCount,
      peakQueuedBytes: fifo.peakBytes,
      deliveredPackets: delivered,
      discardedPackets: discarded
    }),
    metadata: () => structuredClone({
      profile: c.wire.profile,
      timestampBytes: c.wire.timestampBytes,
      acquisition: c.acquisition,
      latestInfo,
      native: {
        protocol: c.protocol,
        observedInfoId,
        expectedInfo: c.expectedInfo ?? null,
        controls: c.controls,
        usbPreparation: prep,
        lastCommand
      }
    }),
    async read() {
      check();
      if (reading) throw new MentalabWireError("busy");
      reading = true;
      try {
        return await bounded2(async () => {
          while (!closed) {
            const batch = fifo.shift();
            if (batch) {
              delivered++;
              return batch;
            }
            await new Promise((resolve) => wake.add(resolve));
          }
          check();
          throw new MentalabWireError("closed");
        }, c.limits.timeoutMs);
      } finally {
        reading = false;
      }
    },
    ...methods
  });
}

// src/integrations/mentalab/wire/native-device.ts
function mentalabNativeDevice(selection, input) {
  const raw = mwObject(input);
  if ("signal" in raw) throw new MentalabWireError("input");
  const c = mentalabNativeConfig(input), s = validateMentalabWireSelection(selection);
  const pinned = {
    ...c.wire,
    source: c.source,
    transport: c.transport,
    controls: c.controls,
    ...c.limits,
    commandTimeNs: c.commandTimeNs,
    ...c.expectedInfo ? { expectedInfo: c.expectedInfo } : {}
  };
  return mentalabPacketDevice(
    s,
    (signal) => connectMentalabNative({ ...pinned, signal }),
    "mentalab:wire:" + c.acquisition,
    c.acquisition === "bluetooth" ? "bluetooth" : c.acquisition === "usb" ? "serial" : "native"
  );
}
export {
  MentalabWireError,
  connectMentalabNative,
  connectMentalabWire,
  createMentalabPacketDecoder,
  decodeMentalabPacket,
  encodeMentalabCommand,
  mentalabBluetoothRequest,
  mentalabCommandStamp,
  mentalabNativeDevice,
  mentalabRecordingDevice,
  mentalabUsbRequest,
  mentalabUsbStreamCommand,
  mentalabWireConfig,
  mentalabWireDevice,
  openMentalabRecording,
  validateMentalabWireSelection
};
