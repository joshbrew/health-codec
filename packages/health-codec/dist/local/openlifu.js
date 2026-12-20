// src/integrations/openlifu/types.ts
var OpenLifuError = class extends Error {
  constructor(code, raw, options2) {
    super("Open-LIFU " + code, options2);
    this.code = code;
    this.raw = raw;
  }
  code;
  raw;
  name = "OpenLifuError";
};

// src/integrations/openlifu/codec.ts
function integer(value, min, max) {
  if (!Number.isSafeInteger(value) || Number(value) < min || Number(value) > max)
    throw new OpenLifuError("input");
  return Number(value);
}
function bytes(value) {
  if (!(value instanceof Uint8Array) || !(value.buffer instanceof ArrayBuffer))
    throw new OpenLifuError("input");
}
function options(value) {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new OpenLifuError("input");
  const copy = {};
  for (const key of Reflect.ownKeys(value)) {
    if (typeof key !== "string" || !["maxPayloadBytes", "maxChunkBytes"].includes(key))
      throw new OpenLifuError("input");
    const d = Object.getOwnPropertyDescriptor(value, key);
    if (!("value" in d)) throw new OpenLifuError("input");
    copy[key] = d.value;
  }
  return {
    max: integer(copy.maxPayloadBytes ?? 4096, 0, 4096),
    maxChunk: integer(copy.maxChunkBytes ?? 65536, 1, 1048576)
  };
}
var table = /* @__PURE__ */ (() => {
  const t = new Uint16Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i << 8;
    for (let bit = 0; bit < 8; bit++)
      c = c & 32768 ? c << 1 ^ 4129 : c << 1;
    t[i] = c & 65535;
  }
  return t;
})();
function openLifuCrc16(input) {
  bytes(input);
  let c = 65535;
  for (const b of input) c = (c << 8 ^ table[(c >>> 8 ^ b) & 255]) & 65535;
  return c;
}
function decodeOpenLifuPacket(input, limits = {}) {
  bytes(input);
  const { max } = options(limits);
  if (input.length > max + 12)
    throw new OpenLifuError("capacity", Uint8Array.from(input.subarray(0, max + 12)));
  if (input.length < 12 || input[0] !== 170)
    throw new OpenLifuError("format", Uint8Array.from(input));
  const length = input[7] << 8 | input[8];
  if (length > max)
    throw new OpenLifuError("capacity", Uint8Array.from(input.subarray(0, 9)));
  if (input.length !== length + 12 || input.at(-1) !== 221)
    throw new OpenLifuError("format", Uint8Array.from(input));
  const crc = input[length + 9] << 8 | input[length + 10];
  if (openLifuCrc16(input.subarray(1, 9 + length)) !== crc)
    throw new OpenLifuError("crc", Uint8Array.from(input));
  const raw = Uint8Array.from(input);
  return {
    profile: "openlifu-uart-sdk-85240fce",
    id: raw[1] << 8 | raw[2],
    packetType: raw[3],
    command: raw[4],
    address: raw[5],
    reserved: raw[6],
    dataLength: length,
    crc,
    raw,
    payload: raw.subarray(9, 9 + length)
  };
}
function createOpenLifuDecoder(limits = {}) {
  const { max, maxChunk } = options(limits);
  let buffer = new Uint8Array(max + 12), used = 0, target = 9, closed = false, busy = false, packets = 0, wireBytes = 0, partialBytes = 0;
  const close = () => {
    if (closed) return;
    partialBytes = used;
    used = 0;
    buffer = new Uint8Array(0);
    closed = true;
  };
  return Object.freeze({
    close,
    stats: () => ({
      packets,
      wireBytes,
      pendingBytes: used,
      partialBytes,
      capacityBytes: buffer.byteLength,
      closed
    }),
    feed(input, emit) {
      if (closed) throw new OpenLifuError("closed");
      if (busy) throw new OpenLifuError("busy");
      bytes(input);
      if (input.length > maxChunk) throw new OpenLifuError("capacity");
      if (typeof emit !== "function") throw new OpenLifuError("input");
      busy = true;
      let consumed = 0;
      try {
        while (consumed < input.length && !closed) {
          const take = Math.min(target - used, input.length - consumed);
          buffer.set(input.subarray(consumed, consumed + take), used);
          used += take;
          consumed += take;
          wireBytes += take;
          if (buffer[0] !== 170) throw new OpenLifuError("format", buffer.slice(0, used));
          if (used < target) continue;
          if (target === 9) {
            const length = buffer[7] << 8 | buffer[8];
            if (length > max) throw new OpenLifuError("capacity", buffer.slice(0, used));
            target = length + 12;
            continue;
          }
          const packet = decodeOpenLifuPacket(buffer.subarray(0, used), {
            maxPayloadBytes: max
          });
          used = 0;
          target = 9;
          packets++;
          if (emit(packet) === false) break;
        }
        return consumed;
      } catch (error) {
        close();
        throw error;
      } finally {
        busy = false;
      }
    }
  });
}

// src/integrations/openlifu/telemetry.ts
var utf8 = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
var ascii = (b) => b.every((v) => v < 128) ? String.fromCharCode(...b) : void 0;
function decodeOpenLifuObservation(packet, options2) {
  if (!options2 || !["console", "transmitter"].includes(options2.component) || !packet || !(packet.payload instanceof Uint8Array) || !(packet.payload.buffer instanceof ArrayBuffer) || packet.payload.length !== packet.dataLength || !Number.isInteger(packet.packetType) || packet.packetType < 0 || packet.packetType > 255)
    throw new OpenLifuError("input");
  const component = options2.component, base = { component, packet }, d = packet.payload, v = new DataView(d.buffer, d.byteOffset, d.byteLength), cmd = packet.command;
  const result = (value) => ({ ...base, ...value }), bad = (expected) => result({ kind: "malformed", expected });
  if (packet.packetType === 239)
    return result({ kind: "device-error", code: packet.reserved });
  if (packet.packetType === 224 || packet.packetType === 225)
    return result({
      kind: "acknowledgment",
      positive: packet.packetType === 224
    });
  if (packet.packetType !== 227)
    return result({ kind: "opaque", reason: "packet-type" });
  if (cmd === 2) {
    if (d.length === 3)
      return result({
        kind: "version",
        encoding: "triplet",
        triplet: [d[0], d[1], d[2]]
      });
    if (!d.length) return result({ kind: "version", encoding: "empty" });
    try {
      return result({
        kind: "version",
        encoding: "text",
        text: utf8.decode(d)
      });
    } catch {
      return result({ kind: "version", encoding: "invalid-utf8" });
    }
  }
  if (cmd === 5)
    return d.length < 12 ? bad("at least12 HWID bytes") : result({
      kind: "hardware-id",
      bytes: d.subarray(0, 12),
      extra: d.subarray(12)
    });
  if (component === "transmitter" && (cmd === 6 || cmd === 7) || component === "console" && (cmd === 55 || cmd === 56)) {
    if (d.length < 4 || component === "console" && d.length !== 4)
      return bad(
        component === "console" ? "exactly4float32 bytes" : "at least4float32 bytes"
      );
    return result({
      kind: "temperature",
      sensor: component === "console" ? cmd === 55 ? "primary" : "secondary" : cmd === 6 ? "core" : "ambient",
      value: v.getFloat32(0, true),
      bits: v.getUint32(0, true),
      unit: "degC",
      extra: d.subarray(4)
    });
  }
  if (component === "transmitter") {
    if (cmd === 20) {
      let text, native;
      try {
        text = utf8.decode(d);
        native = JSON.parse(text);
      } catch {
        return bad("nonempty UTF8 trigger JSON object");
      }
      if (!native || typeof native !== "object" || Array.isArray(native))
        return bad("trigger JSON object");
      const o = native;
      for (const key of [
        "TriggerFrequencyHz",
        "TriggerPulseCount",
        "TriggerPulseWidthUsec",
        "TriggerPulseTrainInterval",
        "TriggerPulseTrainCount",
        "TriggerMode",
        "ProfileIndex",
        "TrainCount"
      ])
        if (Object.hasOwn(o, key) && typeof o[key] !== "number")
          return bad("numeric trigger field " + key);
      if (Object.hasOwn(o, "ProfileIncrement") && typeof o.ProfileIncrement !== "number" && typeof o.ProfileIncrement !== "boolean")
        return bad("numeric/boolean ProfileIncrement");
      if (Object.hasOwn(o, "TriggerStatus") && typeof o.TriggerStatus !== "number" && typeof o.TriggerStatus !== "string")
        return bad("numeric/string TriggerStatus");
      return result({
        kind: "trigger",
        native,
        text
      });
    }
    const kind = cmd === 26 || cmd === 44 ? "module-count" : cmd === 27 ? "module-mode" : cmd === 30 ? "delay-profile" : cmd === 41 ? "pattern-profile" : void 0;
    if (kind)
      return d.length < 1 ? bad("at least1native integer byte") : result({ kind, value: d[0], extra: d.subarray(1) });
    if (cmd === 85)
      return d.length < 6 ? bad("at least6preset capacity bytes") : result({
        kind: "preset-capacity",
        slots: d[0],
        free: d[1],
        slotSize: v.getUint16(2, true),
        blobMax: v.getUint16(4, true),
        extra: d.subarray(6)
      });
    if (cmd === 80) {
      if (d.length < 17 || d.length < 17 + d[16])
        return bad("17-byte preset header and declared ID bytes");
      const idBytes = d.subarray(17, 17 + d[16]);
      let pos = 17 + d[16], trainCounts, thermal, modules;
      if (pos < d.length) {
        const n = d[pos++];
        if (pos + 4 * n > d.length)
          return bad("complete declared train-count array");
        trainCounts = [];
        for (let i = 0; i < n; i++)
          trainCounts.push(v.getUint32(pos + 4 * i, true));
        pos += 4 * n;
        if (pos < d.length) {
          if (pos + 4 > d.length) return bad("complete optional thermal pair");
          thermal = {
            startRaw: v.getInt16(pos, true),
            shutoffRaw: v.getInt16(pos + 2, true),
            countsPerDegC: 10
          };
          pos += 4;
          if (pos + 2 <= d.length) {
            modules = d[pos + 1];
          }
        }
      }
      return result({
        kind: "transmitter-preset",
        count: d[0],
        index: d[1],
        chipCount: d[2],
        profileCount: d[3],
        settingsCrc: v.getUint32(4, true),
        registersCrc: v.getUint32(8, true),
        bakedRegistersCrc: v.getUint32(12, true),
        idBytes,
        idText: ascii(idBytes),
        trainCounts,
        thermal,
        modules,
        extra: d.subarray(pos)
      });
    }
  } else {
    if (cmd === 50)
      return d.length !== 4 ? bad("exactly4voltage float32 bytes") : result({
        kind: "voltage",
        value: v.getFloat32(0, true),
        bits: v.getUint32(0, true),
        unit: "V"
      });
    if (cmd === 58)
      return d.length < 1 ? bad("at least1fan duty byte") : result({ kind: "fan", dutyPercent: d[0], extra: d.subarray(1) });
    if (cmd === 61 || cmd === 62)
      return result({
        kind: "rail-state",
        rail: cmd === 61 ? "hv" : "12v",
        nativeFlag: packet.reserved,
        state: packet.reserved === 0 ? "off" : packet.reserved === 1 ? "on" : "unknown"
      });
    if (cmd === 60)
      return result({ kind: "led-state", value: packet.reserved });
    if (cmd === 64) {
      if (d.length !== 80) return bad("exactly80VMON bytes");
      return result({
        kind: "voltage-monitor",
        channels: Array.from({ length: 8 }, (_, channel) => ({
          channel,
          rawAdc: v.getUint16(channel * 2, true),
          voltage: v.getFloat32(16 + channel * 4, true),
          voltageBits: v.getUint32(16 + channel * 4, true),
          convertedVoltage: v.getFloat32(48 + channel * 4, true),
          convertedVoltageBits: v.getUint32(48 + channel * 4, true)
        }))
      });
    }
    if (cmd === 68) {
      if (!d.length) return result({ kind: "console-preset", entry: null });
      if (d.length < 28 || d.length < 28 + d[27])
        return bad("28-byte console preset header and declared ID bytes");
      const idBytes = d.subarray(28, 28 + d[27]);
      return result({
        kind: "console-preset",
        entry: {
          count: d[0],
          index: d[1],
          selectedRaw: d[2],
          selectedIndex: d[2] === 255 ? null : d[2],
          settingsCrc: v.getUint32(3, true),
          voltage: v.getFloat32(7, true),
          sensitivity: v.getFloat32(11, true),
          appliedVoltage: v.getFloat32(15, true),
          minVoltage: v.getFloat32(19, true),
          maxVoltage: v.getFloat32(23, true),
          idBytes,
          idText: ascii(idBytes),
          extra: d.subarray(28 + d[27])
        }
      });
    }
  }
  return result({ kind: "opaque", reason: "command" });
}

// src/integrations/openlifu/queries.ts
function fields(value, allowed) {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new OpenLifuError("input");
  const result = {};
  for (const k of Reflect.ownKeys(value)) {
    const d = Object.getOwnPropertyDescriptor(value, k);
    if (typeof k !== "string" || !allowed.includes(k) || !("value" in d))
      throw new OpenLifuError("input");
    result[k] = d.value;
  }
  return result;
}
function integer2(n, min, max) {
  if (typeof n !== "number" || !Number.isSafeInteger(n) || n < min || n > max)
    throw new OpenLifuError("input");
  return n;
}
var openLifuReadQueries = /* @__PURE__ */ (() => {
  const query = (packetType, command, kind, args) => Object.freeze({ packetType, command, kind, args });
  const shared = {
    version: query(226, 2, "version", "module"),
    hardwareId: query(226, 5, "hardware-id", "module")
  };
  return Object.freeze({
    transmitter: Object.freeze({
      ...shared,
      coreTemperature: query(234, 6, "temperature", "module"),
      ambientTemperature: query(234, 7, "temperature", "module"),
      trigger: query(234, 20, "trigger", "none"),
      moduleCount: query(234, 26, "module-count", "none"),
      legacyModuleCount: query(230, 44, "module-count", "none"),
      moduleMode: query(234, 27, "module-mode", "module"),
      delayProfile: query(234, 30, "delay-profile", "module"),
      patternProfile: query(234, 41, "pattern-profile", "module"),
      preset: query(234, 80, "transmitter-preset", "index"),
      presetCapacity: query(234, 85, "preset-capacity", "none")
    }),
    console: Object.freeze({
      ...shared,
      primaryTemperature: query(235, 55, "temperature", "none"),
      secondaryTemperature: query(235, 56, "temperature", "none"),
      voltage: query(235, 50, "voltage", "none"),
      fanSpeed: query(235, 58, "fan", "fan"),
      hvStatus: query(235, 61, "rail-state", "none"),
      rail12VStatus: query(235, 62, "rail-state", "none"),
      rgb: query(235, 60, "led-state", "none"),
      voltageMonitor: query(235, 64, "voltage-monitor", "none"),
      preset: query(235, 68, "console-preset", "index")
    })
  });
})();
function queryDescriptor(component, name) {
  if (component !== "transmitter" && component !== "console")
    throw new OpenLifuError("input");
  const table2 = openLifuReadQueries[component];
  if (typeof name !== "string" || !Object.hasOwn(table2, name))
    throw new OpenLifuError("input");
  return table2[name];
}
function encodeOpenLifuQuery(component, name, packetId, ...args) {
  const d = queryDescriptor(component, name);
  integer2(packetId, 1, 65534);
  if (args.length > 1 || d.args === "none" && args.length)
    throw new OpenLifuError("input");
  let address = 0, reserved = 0;
  if (d.args !== "none") {
    const o = fields(args[0] === void 0 ? {} : args[0], [d.args]);
    if (d.args === "index") reserved = integer2(o.index, 0, 255);
    else if (d.args === "module")
      address = integer2(o.module === void 0 ? 0 : o.module, 0, 255);
    else address = integer2(o.fan === void 0 ? 0 : o.fan, 0, 1);
  }
  const raw = new Uint8Array([
    170,
    packetId >>> 8,
    packetId & 255,
    d.packetType,
    d.command,
    address,
    reserved,
    0,
    0,
    0,
    0,
    221
  ]);
  const crc = openLifuCrc16(raw.subarray(1, 9));
  raw[9] = crc >>> 8;
  raw[10] = crc & 255;
  return raw;
}
var openLifuSerialConfig = /* @__PURE__ */ Object.freeze({
  baudRate: 921600,
  dataBits: 8,
  stopBits: 1,
  parity: "none",
  flowControl: "none",
  usbVendorId: 1155,
  transmitterProductId: 22447,
  consoleProductId: 22432
});

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/openlifu/client.ts
import {
  openByteSession,
  runByteSessionIo,
  runByteSessionTask
} from "./byte-session.js";
var OpenLifuQueryError = class extends OpenLifuError {
  constructor(code, request, response) {
    super(code, response.observation.packet.raw);
    this.request = request;
    this.response = response;
  }
  request;
  response;
};
async function connectOpenLifu(input) {
  const o = fields(input, [
    "component",
    "source",
    "openPort",
    "signal",
    "timeoutMs",
    "closeTimeoutMs",
    "maxChunkBytes",
    "maxPayloadBytes",
    "initialPacketId",
    "maxUnmatchedPackets",
    "onPacket"
  ]);
  if (!["transmitter", "console"].includes(o.component) || typeof o.openPort !== "function" || o.signal !== void 0 && !(o.signal instanceof AbortSignal) || o.onPacket !== void 0 && typeof o.onPacket !== "function")
    throw new OpenLifuError("input");
  const identity = fields(o.source, [
    "targetUserId",
    "connectionId",
    "deviceId",
    "transport"
  ]);
  if (Object.keys(identity).length !== 4 || Object.values(identity).some(
    (v) => typeof v !== "string" || !v.trim() || v.length > 256 || /[\x00-\x1f\x7f]/.test(v)
  ))
    throw new OpenLifuError("input");
  const source = createSource(identity), component = o.component;
  const timeoutMs = integer2(
    o.timeoutMs === void 0 ? 15e3 : o.timeoutMs,
    1,
    3e5
  ), closeTimeoutMs = integer2(
    o.closeTimeoutMs === void 0 ? 2e3 : o.closeTimeoutMs,
    1,
    3e4
  ), maxChunkBytes = integer2(
    o.maxChunkBytes === void 0 ? 65536 : o.maxChunkBytes,
    1,
    1048576
  ), maxPayloadBytes = integer2(
    o.maxPayloadBytes === void 0 ? 4096 : o.maxPayloadBytes,
    0,
    4096
  ), maxUnmatched = integer2(
    o.maxUnmatchedPackets === void 0 ? 64 : o.maxUnmatchedPackets,
    0,
    4096
  );
  let nextId = integer2(
    o.initialPacketId === void 0 ? 1 : o.initialPacketId,
    1,
    65534
  ), port, queries = 0, unmatchedPackets = 0, busy = false, lastCloseResult, closing;
  const decoder = createOpenLifuDecoder({ maxChunkBytes, maxPayloadBytes });
  let inner;
  try {
    inner = await openByteSession(
      {
        source,
        signal: o.signal,
        timeoutMs,
        closeTimeoutMs,
        maxChunkBytes,
        openPort: async (signal) => {
          port = await o.openPort(
            signal
          );
          return port;
        }
      },
      decoder,
      (packet, meta) => ({
        component,
        source,
        observation: decodeOpenLifuObservation(packet, { component }),
        receivedTimeMs: meta.receivedTimeMs,
        receivedPacketIndex: meta.receivedPacketIndex
      }),
      1,
      OpenLifuError
    );
  } catch (e) {
    decoder.close();
    throw e;
  }
  const close = () => closing ??= (async () => lastCloseResult = await inner.close())();
  if (typeof port.write !== "function") {
    const closeResult = await close();
    throw Object.assign(new OpenLifuError("input"), { closeResult });
  }
  const observer = o.onPacket;
  const observe = async (reading, context) => {
    try {
      await observer?.(reading, context);
    } catch (cause) {
      throw new OpenLifuError("observer", reading.observation.packet.raw, { cause });
    }
  };
  const exclusive = async (fn) => {
    if (inner.closed) throw new OpenLifuError("closed");
    if (busy) throw new OpenLifuError("busy");
    busy = true;
    try {
      return await runByteSessionTask(inner, fn);
    } catch (e) {
      if (!(e instanceof OpenLifuQueryError && e.code === "device"))
        await close();
      throw e;
    } finally {
      busy = false;
    }
  };
  return Object.freeze({
    component,
    source,
    get closed() {
      return inner.closed;
    },
    api: Object.freeze({
      port: () => port,
      get lastCloseResult() {
        return lastCloseResult;
      }
    }),
    close,
    stats: () => ({ ...decoder.stats(), queries, unmatchedPackets }),
    read: () => exclusive(async () => {
      const reading = await inner.read();
      await observe(reading, { disposition: "passive" });
      return reading;
    }),
    query(name, ...args) {
      const raw = encodeOpenLifuQuery(component, name, nextId, ...args), request = decodeOpenLifuPacket(raw), descriptor = queryDescriptor(component, name);
      return exclusive(async () => {
        const until = performance.now() + timeoutMs;
        nextId = nextId === 65534 ? 1 : nextId + 1;
        queries++;
        await runByteSessionIo(inner, () => port.write(Uint8Array.from(raw)));
        let unmatched = 0;
        for (; ; ) {
          if (performance.now() >= until) throw new OpenLifuError("deadline");
          const reading = await inner.read(), packet = reading.observation.packet;
          const terminal = packet.id === request.id && [227, 239, 225].includes(packet.packetType);
          await observe(reading, {
            disposition: terminal ? "response" : "unmatched",
            request
          });
          if (performance.now() >= until) throw new OpenLifuError("deadline");
          if (!terminal) {
            unmatchedPackets++;
            if (++unmatched > maxUnmatched) throw new OpenLifuError("capacity");
            continue;
          }
          if (packet.command !== request.command)
            throw new OpenLifuQueryError("correlation", request, reading);
          if (packet.packetType === 239 || packet.packetType === 225)
            throw new OpenLifuQueryError("device", request, reading);
          if (reading.observation.kind !== descriptor.kind)
            throw new OpenLifuQueryError("response", request, reading);
          return { ...reading, request };
        }
      });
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
function pullDevice(options2) {
  options2 = { ...options2 };
  const firstWait = bounded(options2.emptyPollMs ?? 10, 1, 1e3), maxWait = bounded(options2.maxEmptyPollMs ?? 250, firstWait, 5e3), maxSkip = bounded(options2.maxSkippedReadings ?? 64, 1, 4096);
  if (typeof options2.connect !== "function" || options2.validate !== void 0 && typeof options2.validate !== "function" || options2.isDone !== void 0 && typeof options2.isDone !== "function")
    throw new TypeError("Invalid pull source");
  const routes = /* @__PURE__ */ new Map();
  for (const [key, value] of Object.entries(options2.routes ?? {})) {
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
        const end = options2.isDone?.(raw);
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
    id: options2.id,
    transport: options2.transport,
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
        const result = options2.connect(input, s.life.signal);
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
        await options2.validate?.(s.connection, input);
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

// src/integrations/openlifu/device.ts
function openLifuDevice(input, mapping) {
  const o = fields(input, [
    "component",
    "source",
    "openPort",
    "timeoutMs",
    "closeTimeoutMs",
    "maxChunkBytes",
    "maxPayloadBytes",
    "initialPacketId",
    "maxUnmatchedPackets",
    "onPacket"
  ]);
  const identity = fields(o.source, [
    "targetUserId",
    "connectionId",
    "deviceId",
    "transport"
  ]);
  const options2 = Object.freeze({
    ...o,
    source: createSource(
      identity
    )
  });
  if (!["console", "transmitter"].includes(options2.component) || typeof options2.openPort !== "function")
    throw new OpenLifuError("input");
  const m = fields(mapping, ["temperature", "profile"]);
  if (!Object.keys(m).length || m.profile !== void 0 && !["version", "hardwareId"].includes(m.profile) || Object.hasOwn(m, "temperature") && !(options2.component === "transmitter" ? ["core", "ambient"] : ["primary", "secondary"]).includes(m.temperature) || Object.hasOwn(m, "profile") && m.profile === void 0)
    throw new OpenLifuError("input");
  const routes = Object.fromEntries(
    Object.entries(m).map(([key, value]) => {
      const name = key === "temperature" ? `${value}Temperature` : value;
      return [
        key,
        {
          read: (c) => c.query(name),
          select: (r) => r.observation
        }
      ];
    })
  );
  return pullDevice({
    id: `openlifu:${options2.component}`,
    transport: options2.source.transport,
    routes,
    connect(setup, signal) {
      fields(setup, []);
      return connectOpenLifu({ ...options2, signal });
    },
    validate(c) {
      if (c.component !== options2.component) throw new OpenLifuError("ownership");
    }
  });
}
export {
  OpenLifuError,
  OpenLifuQueryError,
  connectOpenLifu,
  createOpenLifuDecoder,
  decodeOpenLifuObservation,
  decodeOpenLifuPacket,
  encodeOpenLifuQuery,
  openLifuCrc16,
  openLifuDevice,
  openLifuReadQueries,
  openLifuSerialConfig
};
