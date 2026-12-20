// src/integrations/emotibit/types.ts
var EmotiBitError = class extends Error {
  constructor(code) {
    super(`EmotiBit ${code}`);
    this.code = code;
    this.name = "EmotiBitError";
  }
  code;
};
var emotiBitSignalTags = {
  ppg: ["PI", "PR", "PG"],
  eda: ["EA", "EL", "ER", "SA", "SF", "SR"],
  temperature: ["T0", "T1", "TH"],
  accelerometer: ["AX", "AY", "AZ"],
  gyroscope: ["GX", "GY", "GZ"],
  magnetometer: ["MX", "MY", "MZ"],
  heartRate: ["HR"],
  oxygenSaturation: ["O2"]
};

// src/files/binary.ts
var HealthImportError = class extends Error {
  constructor(code, offset = 0) {
    super(`Health file import failed: ${code} at ${offset}`);
    this.code = code;
    this.offset = offset;
    this.name = "HealthImportError";
  }
  code;
  offset;
};
function utf8Length(text) {
  let length = 0;
  for (const c of text) {
    const n = c.codePointAt(0);
    if (n >= 55296 && n <= 57343) throw new HealthImportError("format");
    length += n < 128 ? 1 : n < 2048 ? 2 : n < 65536 ? 3 : 4;
  }
  return length;
}

// src/files/json.ts
function parseBoundedJson(text, maxValues, maxDepth, error, options) {
  let at = 0, count = 0;
  const fail = () => {
    throw error("format");
  };
  const ws = () => {
    while (at < text.length && " \r\n	".includes(text[at])) at++;
  };
  const charge = () => {
    if (++count > maxValues) throw error("capacity");
  };
  const string = () => {
    const start = at++;
    let escaped = false;
    while (at < text.length) {
      const c = text[at++];
      if (!escaped && c === '"') {
        try {
          const s = JSON.parse(text.slice(start, at));
          utf8Length(s);
          return s;
        } catch {
          return fail();
        }
      }
      if (!escaped && c === "\\") escaped = true;
      else escaped = false;
    }
    return fail();
  };
  const numeric = /-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?/y;
  const read = (depth) => {
    if (depth > maxDepth) throw error("capacity");
    charge();
    ws();
    const c = text[at];
    if (c === '"') return string();
    if (options?.nonFinite === "number")
      for (const [token, value2] of [
        ["NaN", NaN],
        ["Infinity", Infinity],
        ["-Infinity", -Infinity]
      ]) {
        if (text.startsWith(token, at)) {
          at += token.length;
          return value2;
        }
      }
    if (c === "{" || c === "[") {
      const object = c === "{", result = object ? /* @__PURE__ */ Object.create(null) : [];
      at++;
      ws();
      if (text[at] === (object ? "}" : "]")) {
        at++;
        return Object.freeze(result);
      }
      while (true) {
        if (object) {
          if (text[at] !== '"') return fail();
          charge();
          const k = string();
          ws();
          if (text[at++] !== ":" || Object.hasOwn(result, k)) return fail();
          result[k] = read(depth + 1);
        } else result.push(read(depth + 1));
        ws();
        const next = text[at++];
        if (next === (object ? "}" : "]")) return Object.freeze(result);
        if (next !== ",") return fail();
        ws();
      }
    }
    for (const [token, value2] of [
      ["true", true],
      ["false", false],
      ["null", null]
    ])
      if (text.startsWith(token, at)) {
        at += token.length;
        return value2;
      }
    numeric.lastIndex = at;
    const m = numeric.exec(text);
    if (!m) return fail();
    at = numeric.lastIndex;
    const n = Number(m[0]);
    if (!Number.isFinite(n) || Number.isInteger(n) && !Number.isSafeInteger(n) && options?.unsafeIntegers !== "number") {
      if (options?.unsafeIntegers === "bigint" && /^-?\d+$/.test(m[0])) {
        if (m[0].length > 4096) throw error("capacity");
        return BigInt(m[0]);
      }
      return fail();
    }
    const [mantissa, exponent = "0"] = m[0].toLowerCase().split("e"), digits = mantissa.replace("-", "").replace(".", ""), scale = Number(exponent) - (mantissa.split(".")[1]?.length ?? 0);
    if (Number.isInteger(n) && scale < 0) {
      const tail = -scale;
      if (tail > digits.length ? !/^0+$/.test(digits) : !/^0*$/.test(digits.slice(-tail)))
        return fail();
    }
    return n;
  };
  const value = read(0);
  ws();
  if (at !== text.length) return fail();
  return value;
}

// src/integrations/emotibit/metadata.ts
var record = (v) => {
  if (!v || typeof v !== "object" || Array.isArray(v))
    throw new EmotiBitError("format");
  return v;
};
function decodeEmotiBitInfoJson(input) {
  if (!(input instanceof Uint8Array) || !(input.buffer instanceof ArrayBuffer) || !input.length || input.length > 262144)
    throw new EmotiBitError("capacity");
  const raw = new Uint8Array(input);
  let text;
  try {
    text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
      raw
    );
  } catch {
    throw new EmotiBitError("format");
  }
  const json = parseBoundedJson(text, 16384, 16, (c) => new EmotiBitError(c));
  if (!Array.isArray(json) || !json.length || json.length > 128)
    throw new EmotiBitError("format");
  let device;
  const streams = [], tags = /* @__PURE__ */ new Set();
  const strings = [
    "source_id",
    "hardware_version",
    "sku",
    "device_id",
    "feather_version",
    "feather_wifi_mac_addr",
    "firmware_version",
    "firmware_variant",
    "created_at",
    "units",
    "sensor_part_number",
    "channel_format"
  ];
  const numbers = [
    "range",
    "acc_bwp",
    "acc_us",
    "gyr_bwp",
    "gyr_us",
    "samples_averaged",
    "oversampling_rate",
    "LED_power_level",
    "LED_mode",
    "pulse_width",
    "ADC_range",
    "eda_series_resistance",
    "adc_bits",
    "eda_transform_slope",
    "eda_transform_intercept",
    "voltage_reference_1",
    "voltage_reference_2",
    "EDA_feedback_amp_resistance",
    "EDR_amplification",
    "EDA_crossover_filter_frequency",
    "VCC",
    "ISR_ADC_offset_correction"
  ];
  for (const row of json) {
    const info = record(record(row).info);
    if (typeof info.name !== "string" || typeof info.type !== "string")
      throw new EmotiBitError("format");
    for (const key of strings)
      if (info[key] !== void 0 && typeof info[key] !== "string")
        throw new EmotiBitError("format");
    if (info.name === "EmotiBitData") {
      if (device || info.typeTags !== void 0)
        throw new EmotiBitError("format");
      device = info;
      continue;
    }
    if (!Array.isArray(info.typeTags) || !info.typeTags.length || info.typeTags.length > 256 || !Number.isSafeInteger(info.channel_count) || info.channel_count !== info.typeTags.length || typeof info.channel_format !== "string")
      throw new EmotiBitError("format");
    for (const tag of info.typeTags) {
      if (typeof tag !== "string" || !/^[\x21-\x7e]{2}$/.test(tag) || tag.includes(",") || tags.has(tag))
        throw new EmotiBitError("format");
      tags.add(tag);
    }
    if (info.nominal_srate !== void 0 && info.nominal_srate !== null && (typeof info.nominal_srate !== "number" || info.nominal_srate < 0))
      throw new EmotiBitError("format");
    for (const key of ["sensor_serial_number_a", "sensor_serial_number_b"])
      if (info[key] !== void 0 && (!Number.isSafeInteger(info[key]) || Number(info[key]) < 0 || Number(info[key]) > 4294967295))
        throw new EmotiBitError("format");
    if (info.oversampling_rate !== void 0 && info.oversampling_rate !== null && typeof info.oversampling_rate !== "number")
      throw new EmotiBitError("format");
    if (info.setup !== void 0) {
      const setup = record(info.setup);
      for (const key of numbers)
        if (setup[key] !== void 0 && setup[key] !== null && typeof setup[key] !== "number")
          throw new EmotiBitError("format");
      if (setup.resolution !== void 0 && typeof setup.resolution !== "string" || setup.enable_digital_filter !== void 0 && typeof setup.enable_digital_filter !== "boolean")
        throw new EmotiBitError("format");
    }
    streams.push(info);
  }
  if (!device) throw new EmotiBitError("format");
  return Object.freeze({
    device,
    streams: Object.freeze(streams),
    records: json,
    raw
  });
}
function emotiBitChannelInfo(file, tag) {
  return file.streams.find((s) => s.typeTags.includes(tag));
}
function emotiBitModeStatus(packet) {
  if (packet.header.typeTag !== "EM" || packet.header.protocolVersion !== 1 || packet.truncated || packet.header.dataLength !== 4)
    throw new EmotiBitError("format");
  const t = packet.tokens.at(-1) === "" ? packet.tokens.slice(0, -1) : packet.tokens;
  const active = t[1] === "RB", power = t[active ? 4 : 3];
  if (t[0] !== "RS" || !["RB", "RE"].includes(t[1]) || t.length !== (active ? 5 : 4) || active && !t[2] || t[active ? 3 : 2] !== "PS" || !["MN", "ML", "MM", "MO", "MH"].includes(power))
    throw new EmotiBitError("format");
  return {
    recording: active ? { state: "RB", filename: t[2] } : { state: "RE" },
    power,
    raw: packet
  };
}

// src/integrations/emotibit/codec.ts
var utf8 = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
var signalTags = /* @__PURE__ */ new Set([
  ...Object.values(emotiBitSignalTags).flat(),
  "BI",
  "H0",
  "BV",
  "B%",
  "SD"
]);
function emotiBound(v, min, max) {
  if (!Number.isSafeInteger(v) || v < min || v > max)
    throw new EmotiBitError("input");
  return v;
}
function uint(s, max) {
  if (!/^\d{1,10}$/.test(s)) throw new EmotiBitError("format");
  const n = Number(s);
  if (n > max) throw new EmotiBitError("format");
  return n;
}
function decodeEmotiBitPacket(bytes) {
  if (!(bytes instanceof Uint8Array) || !(bytes.buffer instanceof ArrayBuffer) || !bytes.length || bytes.length > 65507)
    throw new EmotiBitError("capacity");
  let text;
  try {
    text = utf8.decode(bytes);
  } catch {
    throw new EmotiBitError("format");
  }
  const terminated = text.endsWith("\n");
  if (terminated) text = text.slice(0, -1);
  if (text.includes("\n") || text.includes("\r") || text.includes("\0"))
    throw new EmotiBitError("format");
  const values = [];
  let at = 0;
  for (let i = 0; i < 5; i++) {
    const comma2 = text.indexOf(",", at);
    if (comma2 < 0) throw new EmotiBitError("format");
    values.push(text.slice(at, comma2));
    at = comma2 + 1;
  }
  const comma = text.indexOf(",", at);
  values.push(comma < 0 ? text.slice(at) : text.slice(at, comma));
  const payload = comma < 0 ? "" : text.slice(comma + 1);
  if (!/^[\x21-\x7e]{2}$/.test(values[3]) || values[3].includes(","))
    throw new EmotiBitError("format");
  const header = {
    timestamp: uint(values[0], 4294967295),
    packetNumber: uint(values[1], 65535),
    dataLength: uint(values[2], 65535),
    typeTag: values[3],
    protocolVersion: uint(values[4], 255),
    dataReliability: uint(values[5], 255)
  };
  const tokens = comma < 0 ? [] : payload.split(",");
  return {
    header,
    raw: new Uint8Array(bytes),
    payload,
    tokens,
    truncated: payload.includes(""),
    terminated
  };
}
function decodeEmotiBitDatagram(bytes, options = {}) {
  const max = emotiBound(options.maxDatagramBytes ?? 65507, 32, 65507), maxPackets = emotiBound(options.maxPacketsPerDatagram ?? 256, 1, 4096);
  if (!(bytes instanceof Uint8Array) || !(bytes.buffer instanceof ArrayBuffer) || !bytes.length || bytes.length > max)
    throw new EmotiBitError("capacity");
  if (bytes[bytes.length - 1] !== 10) throw new EmotiBitError("format");
  const packets = [];
  let start = 0;
  for (let i = 0; i < bytes.length; i++)
    if (bytes[i] === 10) {
      if (packets.length === maxPackets) throw new EmotiBitError("capacity");
      if (i === start) throw new EmotiBitError("format");
      packets.push(decodeEmotiBitPacket(bytes.subarray(start, i + 1)));
      start = i + 1;
    }
  return packets;
}
function emotiBitSignal(packet, info) {
  const h = packet.header;
  if (h.protocolVersion !== 1 || !signalTags.has(h.typeTag) || packet.truncated)
    return void 0;
  let tokens = packet.tokens;
  if (tokens.length === h.dataLength + 1 && tokens.at(-1) === "")
    tokens = tokens.slice(0, -1);
  if (tokens.length !== h.dataLength) throw new EmotiBitError("format");
  const samples = new Float64Array(tokens.length), finite = new Uint8Array(tokens.length);
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (/^[+-]?nan$/i.test(t)) samples[i] = NaN;
    else if (/^[+-]?(?:inf|infinity)$/i.test(t))
      samples[i] = t.startsWith("-") ? -Infinity : Infinity;
    else {
      if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(t))
        throw new EmotiBitError("format");
      samples[i] = Number(t);
      if (!Number.isFinite(samples[i])) throw new EmotiBitError("format");
    }
    finite[i] = Number.isFinite(samples[i]) ? 1 : 0;
  }
  return {
    tag: h.typeTag,
    header: h,
    samples,
    finite,
    unit: "native-unspecified",
    metadata: info ? emotiBitChannelInfo(info, h.typeTag) : void 0,
    raw: packet
  };
}
function emotiBitEvents(batch) {
  const raw = batch.packets.filter(
    (p) => p.header.protocolVersion === 1 && !signalTags.has(p.header.typeTag)
  );
  return {
    data: {
      events: raw.map((p) => ({
        clock: {
          kind: "device",
          value: p.header.timestamp,
          unit: "native-header-tick",
          clockId: JSON.stringify([batch.source.connectionId, batch.source.deviceId]) + ":header"
        },
        code: { system: "emotibit:packet-type", value: p.header.typeTag }
      }))
    },
    raw,
    done: false
  };
}

// src/integrations/emotibit/datagrams.ts
import {
  connectDatagramFeed
} from "./datagrams.js";
function connectEmotiBitFeed(input, project) {
  return connectDatagramFeed(input, EmotiBitError, project);
}

// src/integrations/emotibit/client.ts
async function connectEmotiBit(input) {
  const info = input.info ? decodeEmotiBitInfoJson(input.info.raw) : void 0;
  return connectEmotiBitFeed(input, (d, c) => {
    const parsed = decodeEmotiBitDatagram(d.bytes, {
      maxDatagramBytes: c.maxDatagramBytes,
      maxPacketsPerDatagram: c.maxPacketsPerDatagram
    });
    return {
      packetCount: parsed.length,
      batch: {
        source: c.source,
        packets: parsed,
        raw: new Uint8Array(d.bytes),
        receivedTimeMs: d.receivedTimeMs,
        peer: d.peer ? { ...d.peer } : void 0,
        receivedDatagramIndex: c.index,
        clock: "native-header-counter-no-sample-time-inference",
        info
      }
    };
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

// src/integrations/emotibit/device.ts
function emotiBitDevice(metrics, input) {
  if (!Array.isArray(metrics) || !metrics.length || new Set(metrics).size !== metrics.length || metrics.some((m) => m !== "events" && !Object.hasOwn(emotiBitSignalTags, m)))
    throw new EmotiBitError("input");
  const o = { ...input, source: { ...input.source } }, routes = {};
  for (const metric of metrics)
    routes[metric] = {
      read: (c) => c.read(),
      select: (b) => {
        if (metric === "events") {
          const events = emotiBitEvents(b).data.events;
          return events.length ? events : void 0;
        }
        const tags = emotiBitSignalTags[metric], signals = b.packets.filter((p) => tags.includes(p.header.typeTag)).map((p) => emotiBitSignal(p, b.info)).filter((v) => v !== void 0);
        return signals.length ? signals : void 0;
      }
    };
  return pullDevice({
    id: "emotibit:datagrams",
    transport: "emotibit-datagrams",
    routes,
    connect(setup, signal) {
      if (!setup || typeof setup !== "object" || Object.keys(setup).length)
        throw new EmotiBitError("ownership");
      return connectEmotiBit({ ...o, signal });
    }
  });
}

// src/integrations/emotibit/tags.ts
var emotiBitTypeTags = {
  EDA: "EA",
  EDL: "EL",
  EDR: "ER",
  PPG_INFRARED: "PI",
  PPG_RED: "PR",
  PPG_GREEN: "PG",
  SPO2: "O2",
  TEMPERATURE_0: "T0",
  TEMPERATURE_1: "T1",
  THERMOPILE: "TH",
  HUMIDITY_0: "H0",
  ACCELEROMETER_X: "AX",
  ACCELEROMETER_Y: "AY",
  ACCELEROMETER_Z: "AZ",
  GYROSCOPE_X: "GX",
  GYROSCOPE_Y: "GY",
  GYROSCOPE_Z: "GZ",
  MAGNETOMETER_X: "MX",
  MAGNETOMETER_Y: "MY",
  MAGNETOMETER_Z: "MZ",
  BATTERY_VOLTAGE: "BV",
  BATTERY_PERCENT: "B%",
  BUTTON_PRESS_SHORT: "BS",
  BUTTON_PRESS_LONG: "BL",
  DATA_CLIPPING: "DC",
  DATA_OVERFLOW: "DO",
  SD_CARD_PERCENT: "SD",
  RESET: "RS",
  EMOTIBIT_DEBUG: "DB",
  ACK: "AK",
  NACK: "NK",
  REQUEST_DATA: "RD",
  TIMESTAMP_EMOTIBIT: "TE",
  TIMESTAMP_LOCAL: "TL",
  TIMESTAMP_UTC: "TU",
  TIMESTAMP_CROSS_TIME: "TX",
  EMOTIBIT_MODE: "EM",
  EMOTIBIT_INFO: "EI",
  HEART_RATE: "HR",
  INTER_BEAT_INTERVAL: "BI",
  SKIN_CONDUCTANCE_RESPONSE_AMPLITUDE: "SA",
  SKIN_CONDUCTANCE_RESPONSE_FREQ: "SF",
  SKIN_CONDUCTANCE_RESPONSE_RISE_TIME: "SR",
  GPS_LATLNG: "GL",
  GPS_SPEED: "GS",
  GPS_BEARING: "GB",
  GPS_ALTITUDE: "GA",
  USER_NOTE: "UN",
  LSL_MARKER: "LM",
  RECORD_BEGIN: "RB",
  RECORD_END: "RE",
  MODE_NORMAL_POWER: "MN",
  MODE_LOW_POWER: "ML",
  MODE_MAX_LOW_POWER: "MM",
  MODE_WIRELESS_OFF: "MO",
  MODE_HIBERNATE: "MH",
  MODE_BLUETOOTH: "MB",
  EMOTIBIT_DISCONNECT: "ED",
  SERIAL_DATA_ON: "S+",
  SERIAL_DATA_OFF: "S-",
  PING: "PN",
  PONG: "PO",
  HELLO_EMOTIBIT: "HE",
  HELLO_HOST: "HH",
  EMOTIBIT_CONNECT: "EC",
  WIFI_ADD: "WA",
  WIFI_DELETE: "WD",
  LIST: "LS"
};

// src/integrations/emotibit/control.ts
var emotiBitPowerTags = {
  normal: "MN",
  low: "ML",
  "maximum-low": "MM",
  "wireless-off": "MO",
  hibernate: "MH"
};
function encodeEmotiBitHostPacket(tag, sequence, timestamp, payload = []) {
  if (![
    "HE",
    "EC",
    "PN",
    "MN",
    "ML",
    "MM",
    "MO",
    "MH",
    "RB",
    "RE",
    "ED",
    "TL",
    "TU",
    "AK"
  ].includes(tag))
    throw new EmotiBitError("input");
  emotiBound(sequence, 0, 65535);
  emotiBound(timestamp, 0, 4294967295);
  if (!Array.isArray(payload) || payload.length > 16 || payload.some((v) => typeof v !== "string" || /[\x00-\x1f,]/.test(v)))
    throw new EmotiBitError("input");
  const count = payload.length;
  if (["HE", "MN", "ML", "MM", "MO", "MH", "RE", "ED"].includes(tag) && count !== 0 || tag === "EC" && (count !== 4 || payload[0] !== "CP" || payload[2] !== "DP") || tag === "PN" && (count !== 2 || payload[0] !== "DP") || ["RB", "TL", "TU"].includes(tag) && count !== 1 || tag === "AK" && (count !== 2 || payload[1] !== "RD" || !/^\d+$/.test(payload[0]) || Number(payload[0]) > 65535))
    throw new EmotiBitError("input");
  if (tag === "EC") {
    port(payload[1], "input");
    port(payload[3], "input");
  }
  if (tag === "PN") port(payload[1], "input");
  if (tag === "RB" && (!/^[A-Za-z0-9][A-Za-z0-9_.-]{0,79}$/.test(payload[0]) || payload[0].includes("..")))
    throw new EmotiBitError("input");
  if ((tag === "TL" || tag === "TU") && !/^\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}-\d{6}$/.test(payload[0]))
    throw new EmotiBitError("input");
  const bytes = new TextEncoder().encode(
    `${timestamp},${sequence},${count},${tag},1,100${count ? "," + payload.join(",") : ""}
`
  );
  if (bytes.length > 255) throw new EmotiBitError("capacity");
  return bytes;
}
function port(s, code = "format") {
  if (!/^\d{1,5}$/.test(s) || Number(s) < 1 || Number(s) > 65535)
    throw new EmotiBitError(code);
  return Number(s);
}
function pairs(packet) {
  if (packet.header.protocolVersion !== 1 || packet.truncated || packet.tokens.length > 32)
    throw new EmotiBitError("format");
  const tokens = packet.tokens.at(-1) === "" ? packet.tokens.slice(0, -1) : packet.tokens;
  if (tokens.length % 2) throw new EmotiBitError("format");
  const out = /* @__PURE__ */ Object.create(null);
  for (let i = 0; i < tokens.length; i += 2) {
    if (!tokens[i] || Object.hasOwn(out, tokens[i]))
      throw new EmotiBitError("format");
    out[tokens[i]] = tokens[i + 1];
  }
  return out;
}
function emotiBitHello(packet) {
  if (packet.header.typeTag !== "HH") throw new EmotiBitError("format");
  const p = pairs(packet);
  if (!p.DI || p.DI.length > 128 || /[\x00-\x1f]/.test(p.DI) || p.DP === void 0)
    throw new EmotiBitError("format");
  const dataPort = p.DP === "-1" ? -1 : port(p.DP);
  return { deviceId: p.DI, dataPort, available: dataPort === -1, raw: packet };
}
function emotiBitPong(packet) {
  if (packet.header.typeTag !== "PO") throw new EmotiBitError("format");
  const p = pairs(packet);
  return { dataPort: port(p.DP), raw: packet };
}
function decodeEmotiBitControl(bytes) {
  const p = decodeEmotiBitPacket(bytes);
  if (!p.terminated || p.header.protocolVersion !== 1)
    throw new EmotiBitError("format");
  return p;
}

// src/integrations/emotibit/osc.ts
import { decodeOscDatagram, oscFloat32, OscError } from "./osc.js";
var emotiBitOscDefaultPatch = Object.freeze({
  "/EmotiBit/0/PPG:RED": "PR",
  "/EmotiBit/0/PPG:IR": "PI",
  "/EmotiBit/0/PPG:GRN": "PG",
  "/EmotiBit/0/HR": "HR",
  "/EmotiBit/0/EDA": "EA",
  "/EmotiBit/0/SCR:AMP": "SA",
  "/EmotiBit/0/SCR:RIS": "SR",
  "/EmotiBit/0/SCR:FREQ": "SF",
  "/EmotiBit/0/HUMIDITY": "H0",
  "/EmotiBit/0/ACC:X": "AX",
  "/EmotiBit/0/ACC:Y": "AY",
  "/EmotiBit/0/ACC:Z": "AZ",
  "/EmotiBit/0/GYRO:X": "GX",
  "/EmotiBit/0/GYRO:Y": "GY",
  "/EmotiBit/0/GYRO:Z": "GZ",
  "/EmotiBit/0/MAG:X": "MX",
  "/EmotiBit/0/MAG:Y": "MY",
  "/EmotiBit/0/MAG:Z": "MZ",
  "/EmotiBit/0/THERM": "TH",
  "/EmotiBit/0/TEMP": "T0"
});
function decodeEmotiBitOscDatagram(input, o = {}) {
  emotiBound(o.maxSamplesPerMessage ?? 4096, 1, 16384);
  try {
    const decoded = decodeOscDatagram(input, o);
    return {
      raw: decoded.raw,
      messages: decoded.messages.map((m) => {
        const { argumentPayload, ...base } = m;
        return /^,f*$/.test(m.typeTags) ? {
          ...base,
          format: "float32",
          ...oscFloat32(m, o.maxSamplesPerMessage)
        } : { ...base, format: "uninterpreted", argumentPayload };
      })
    };
  } catch (e) {
    if (e instanceof OscError) throw new EmotiBitError(e.code);
    throw e;
  }
}
async function connectEmotiBitOsc(input) {
  const o = { ...input }, info = o.info ? decodeEmotiBitInfoJson(o.info.raw) : void 0;
  emotiBound(o.maxBundleDepth ?? 8, 1, 16);
  emotiBound(o.maxSamplesPerMessage ?? 4096, 1, 16384);
  return connectEmotiBitFeed(o, (d, c) => {
    const parsed = decodeEmotiBitOscDatagram(d.bytes, {
      ...o,
      maxDatagramBytes: c.maxDatagramBytes,
      maxPacketsPerDatagram: c.maxPacketsPerDatagram
    });
    return {
      packetCount: parsed.messages.length,
      batch: {
        ...parsed,
        source: c.source,
        receivedTimeMs: d.receivedTimeMs,
        peer: d.peer ? { ...d.peer } : void 0,
        receivedDatagramIndex: c.index,
        clock: "native-sensor-clock-not-forwarded",
        info
      }
    };
  });
}
function emotiBitOscDevice(metrics, input) {
  if (!Array.isArray(metrics) || !metrics.length || new Set(metrics).size !== metrics.length || metrics.some((m) => !Object.hasOwn(emotiBitSignalTags, m)))
    throw new EmotiBitError("input");
  const o = { ...input, source: { ...input.source } }, patch = new Map(Object.entries(input.patch ?? emotiBitOscDefaultPatch)), validTags = /* @__PURE__ */ new Set([
    ...Object.values(emotiBitSignalTags).flat(),
    "BI",
    "H0",
    "BV",
    "B%",
    "SD"
  ]);
  if (!patch.size || patch.size > 256 || [...patch].some(
    ([a, t]) => !/^\/[\x21-\x7e]{1,1023}$/.test(a) || /[#*,?\[\]{}]/.test(a) || !validTags.has(t)
  ))
    throw new EmotiBitError("input");
  const routes = {};
  for (const metric of metrics)
    routes[metric] = {
      read: (c) => c.read(),
      select: (b) => {
        const tags = emotiBitSignalTags[metric], signals = [];
        for (const message of b.messages) {
          const tag = patch.get(message.address);
          if (tag && tags.includes(tag) && message.format === "float32" && message.samples.length)
            signals.push({
              tag,
              address: message.address,
              samples: message.samples,
              finite: message.finite,
              unit: "native-unspecified",
              metadata: b.info ? emotiBitChannelInfo(b.info, tag) : void 0,
              clock: "native-sensor-clock-not-forwarded",
              raw: message
            });
        }
        return signals.length ? signals : void 0;
      }
    };
  return pullDevice({
    id: "emotibit:osc",
    transport: "emotibit-osc",
    routes,
    connect: (setup, signal) => {
      if (!setup || typeof setup !== "object" || Object.keys(setup).length)
        throw new EmotiBitError("ownership");
      return connectEmotiBitOsc({ ...o, signal });
    }
  });
}
export {
  EmotiBitError,
  connectEmotiBit,
  connectEmotiBitOsc,
  decodeEmotiBitControl,
  decodeEmotiBitDatagram,
  decodeEmotiBitInfoJson,
  decodeEmotiBitOscDatagram,
  decodeEmotiBitPacket,
  emotiBitChannelInfo,
  emotiBitDevice,
  emotiBitEvents,
  emotiBitHello,
  emotiBitModeStatus,
  emotiBitOscDefaultPatch,
  emotiBitOscDevice,
  emotiBitPong,
  emotiBitPowerTags,
  emotiBitSignal,
  emotiBitSignalTags,
  emotiBitTypeTags,
  encodeEmotiBitHostPacket
};
