// src/integrations/tmsi/saga/abi-schema.ts
var sagaStructures = {
  TMSiDevList: {
    pack: 2,
    fields: [
      ["TMSiDeviceID", "u16"],
      ["DSSerialNr", "u32"],
      ["DRAvailable", "u16"],
      ["DRSerialNr", "u32"]
    ]
  },
  TMSiDevStatReport: {
    pack: 2,
    fields: [
      ["DSSerialNr", "u32"],
      ["DRSerialNr", "u32"],
      ["DSInterface", "u16"],
      ["DRInterface", "u16"],
      ["DSDevAPIVersion", "u16"],
      ["DRAvailable", "u16"],
      ["NrOfBatteries", "u16"],
      ["NrOfChannels", "u16"]
    ]
  },
  TMSiDevFullStatReport: {
    pack: 2,
    fields: [
      ["DSSerialNr", "u32"],
      ["DRSerialNr", "u32"],
      ["DRWiFiPaired", "u32"],
      ["KeepAliveTimeout", "i16"],
      ["PowerState", "u16"],
      ["DSTemp", "i16"],
      ["DRTemp", "i16"]
    ]
  },
  TMSiDevBatReport: {
    pack: 2,
    fields: [
      ["BatID", "i16"],
      ["BatTemp", "i16"],
      ["BatVoltage", "i16"],
      ["BatRemainingCapacity", "i16"],
      ["BatFullChargeCapacity", "i16"],
      ["BatAverageCurrent", "i16"],
      ["BatTimeToEmpty", "i16"],
      ["BatStateOfCharge", "i16"],
      ["BatStateOfHealth", "i16"],
      ["BatCycleCount", "i16"]
    ]
  },
  TMSiTime: {
    pack: 2,
    fields: [
      ["Seconds", "i16"],
      ["Minutes", "i16"],
      ["Hours", "i16"],
      ["DayOfMonth", "i16"],
      ["Month", "i16"],
      ["Year", "i16"],
      ["WeekDay", "i16"],
      ["YearDay", "i16"]
    ]
  },
  TMSiDevStorageReport: {
    pack: 2,
    fields: [
      ["TotalSizeMB", "u32"],
      ["UsedSizeMB", "u32"]
    ]
  },
  TMSiDevGetConfig: {
    pack: 2,
    fields: [
      ["DRSerialNumber", "u32"],
      ["DRDevID", "u16"],
      ["NrOfHWChannels", "u16"],
      ["NrOfChannels", "u16"],
      ["NrOfSensors", "u16"],
      ["BaseSampleRateHz", "u16"],
      ["AltBaseSampleRateHz", "u16"],
      ["ConfiguredInterface", "u16"],
      ["InterFaceBandWidth", "i32"],
      ["TriggersEnabled", "i16"],
      ["RefMethod", "i16"],
      ["AutoRefMethod", "i16"],
      ["DRSyncOutDiv", "i16"],
      ["DRSyncOutDutyCycl", "i16"],
      ["DSSyncOutDiv", "i16"],
      ["DSSyncOutDutyCycl", "i16"],
      ["RepairLogging", "i16"],
      ["AmbRecording", "i16"],
      ["AvailableRecordings", "i16"],
      ["DeviceName", ["char", 18]]
    ]
  },
  TMSiDevChDesc: {
    pack: 2,
    fields: [
      ["ChannelType", "u16"],
      ["ChannelFormat", "u16"],
      ["ChanDivider", "i16"],
      ["ImpDivider", "i16"],
      ["ChannelBandWidth", "i32"],
      ["Exp", "i16"],
      ["UnitName", ["char", 10]],
      ["DefChanName", ["char", 10]],
      ["AltChanName", ["char", 10]]
    ]
  },
  TMSiDevGetSens: {
    pack: 2,
    fields: [
      ["ChanNr", "u16"],
      ["IOMode", "i16"],
      ["SensorID", "i16"],
      ["SensorMetaData", ["i8", 128]]
    ]
  },
  TMSiDevSampleReq: {
    pack: 2,
    fields: [
      ["SetSamplingMode", "u16"],
      ["DisableAutoswitch", "u16"],
      ["DisableRepairLogging", "u16"],
      ["DisableAvrRefCalc", "u16"]
    ]
  },
  TMSiDevImpReq: {
    pack: 2,
    fields: [["SetImpedanceMode", "u16"]]
  },
  TMSiDevSetConfig: {
    pack: 2,
    fields: [
      ["DRSerialNumber", "u32"],
      ["NrOfChannels", "u16"],
      ["SetBaseSampleRateHz", "u16"],
      ["SetConfiguredInterface", "u16"],
      ["SetTriggers", "i16"],
      ["SetRefMethod", "i16"],
      ["SetAutoRefMethod", "i16"],
      ["SetDRSyncOutDiv", "i16"],
      ["DRSyncOutDutyCycl", "i16"],
      ["SetRepairLogging", "i16"],
      ["PerformFactoryReset", "i16"],
      ["StoreAsDefault", "i16"],
      ["WebIfCtrl", "u16"],
      ["PinKey", ["i8", 4]]
    ]
  },
  TMSiDevSetChCfg: {
    pack: 2,
    fields: [
      ["ChanNr", "u16"],
      ["ChanDivider", "i16"],
      ["AltChanName", ["i8", 10]]
    ]
  },
  TMSiDevRecList: {
    pack: 2,
    fields: [
      ["RecFileID", "u16"],
      ["RecFileName", ["char", 32]],
      ["StartTime", "TMSiTime"],
      ["StopTime", "TMSiTime"]
    ]
  },
  TMSiDevRecDetails: {
    pack: 2,
    fields: [
      ["StructID", "i16"],
      ["ProtoVer", "i16"],
      ["RecFileType", "i16"],
      ["RecFileID", "i16"],
      ["StorageStatus", "i32"],
      ["NoOfSamples", "i32"],
      ["RecFileName", ["char", 32]],
      ["StartTime", "TMSiTime"],
      ["StopTime", "TMSiTime"],
      ["ImpAvailable", "i16"],
      ["PatientID", ["char", 128]],
      ["UserString1", ["char", 64]],
      ["UserString2", ["char", 64]]
    ]
  },
  TMSiDevImpReport: {
    pack: 2,
    fields: [
      ["ChanNr", "u16"],
      ["Impedance", "f32"]
    ]
  },
  TMSiDevRecCfg: {
    pack: 2,
    fields: [
      ["ProtoVer", "i16"],
      ["FileType", "i16"],
      ["StartControl", "i16"],
      ["EndControl", "i32"],
      ["StorageStatus", "i32"],
      ["InitIdentifier", "i32"],
      ["PrefixFileName", ["i8", 16]],
      ["StartTime", "TMSiTime"],
      ["StopTime", "TMSiTime"],
      ["IntervalSeconds", "i16"],
      ["IntervalMinutes", "i16"],
      ["IntervalHours", "i16"],
      ["IntervalDays", "i16"],
      ["AlarmTimeCount", "i32"],
      ["PreImp", "i16"],
      ["PreImpSec", "i16"],
      ["PatientID", ["i8", 128]],
      ["UserString1", ["i8", 64]],
      ["UserString2", ["i8", 64]]
    ]
  }
};

// src/integrations/tmsi/sdk/types.ts
var tmsiSdkChannelTypes = Object.freeze({
  unknown: 0,
  unipolar: 1,
  bipolar: 2,
  auxiliary: 3,
  sensor: 4,
  status: 5,
  counter: 6,
  impedance: 7,
  cyclingStatus: 8,
  allTypes: 9
});
var TmsiSdkError = class extends Error {
  constructor(code) {
    super(`TMSi SDK: ${code}`);
    this.code = code;
    this.name = "TmsiSdkError";
  }
  code;
};

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/tmsi/sdk/snapshot.ts
function sdkObject(value, keys) {
  if (!value || typeof value !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(value)))
    throw new TmsiSdkError("input");
  const copy = /* @__PURE__ */ Object.create(null);
  for (const key of Reflect.ownKeys(value)) {
    const d = Object.getOwnPropertyDescriptor(value, key);
    if (typeof key !== "string" || !keys.includes(key) || !d.enumerable || !("value" in d) || d.value === void 0)
      throw new TmsiSdkError("input");
    copy[key] = d.value;
  }
  return copy;
}
function sdkInteger(v, min, max) {
  if (typeof v !== "number" || !Number.isSafeInteger(v) || v < min || v > max)
    throw new TmsiSdkError("capacity");
  return v;
}
function text(v) {
  if (typeof v !== "string" || v.length > 256 || /[\x00-\x1f\x7f]/.test(v))
    throw new TmsiSdkError("metadata");
  return v;
}
function sdkArray(v, min, max) {
  if (!Array.isArray(v) || Object.getPrototypeOf(v) !== Array.prototype || v.length < min || v.length > max || Reflect.ownKeys(v).length !== v.length + 1)
    throw new TmsiSdkError("capacity");
  return Array.from({ length: v.length }, (_, i) => {
    const d = Object.getOwnPropertyDescriptor(v, String(i));
    if (!d || !("value" in d)) throw new TmsiSdkError("input");
    return d.value;
  });
}
function sdkSource(v) {
  const s = sdkObject(v, [
    "targetUserId",
    "connectionId",
    "deviceId",
    "transport"
  ]);
  for (const k of ["targetUserId", "connectionId", "deviceId", "transport"])
    if (!text(s[k]).length) throw new TmsiSdkError("ownership");
  return createSource(s);
}
function sdkSameSource(a, b) {
  if (a.targetUserId !== b.targetUserId || a.connectionId !== b.connectionId || a.deviceId !== b.deviceId || a.transport !== b.transport)
    throw new TmsiSdkError("ownership");
}
function sdkLimits(v = {}) {
  const o = sdkObject(v, ["maxSamples", "maxValues", "maxRetainedBytes"]);
  return Object.freeze({
    maxSamples: sdkInteger(o.maxSamples ?? 4096, 1, 65536),
    maxValues: sdkInteger(o.maxValues ?? 262144, 1, 1048576),
    maxRetainedBytes: sdkInteger(o.maxRetainedBytes ?? 8388608, 1024, 67108864)
  });
}
var typedPrototype = Object.getPrototypeOf(Float64Array.prototype);
var arrayBuffer = Object.getOwnPropertyDescriptor(
  typedPrototype,
  "buffer"
).get;
var arrayLength = Object.getOwnPropertyDescriptor(
  typedPrototype,
  "length"
).get;
var bufferLength = Object.getOwnPropertyDescriptor(
  ArrayBuffer.prototype,
  "byteLength"
).get;

// src/integrations/tmsi/native-structure.ts
var numeric = {
  u16: [0, 65535],
  u32: [0, 4294967295],
  i16: [-32768, 32767],
  i32: [-2147483648, 2147483647],
  i8: [-128, 127],
  u8: [0, 255]
};
var typedProto = Object.getPrototypeOf(Uint8Array.prototype);
var bufferGetter = Object.getOwnPropertyDescriptor(typedProto, "buffer").get;
var lengthGetter = Object.getOwnPropertyDescriptor(typedProto, "length").get;
var bufferBytes = Object.getOwnPropertyDescriptor(
  ArrayBuffer.prototype,
  "byteLength"
).get;
function nativeArray(value, prototype, length, maximum) {
  if (!ArrayBuffer.isView(value) || Object.getPrototypeOf(value) !== prototype)
    throw new TmsiSdkError("format");
  const buffer = bufferGetter.call(value);
  if (!(buffer instanceof ArrayBuffer) || lengthGetter.call(value) !== length)
    throw new TmsiSdkError("format");
  if (bufferBytes.call(buffer) > maximum) throw new TmsiSdkError("capacity");
  return value;
}
function nativeStructure(value, fields, structures = {}, depth = 0) {
  if (depth > 8) throw new TmsiSdkError("capacity");
  const o = sdkObject(
    value,
    fields.map((f) => f[0])
  ), out = {};
  for (const [key, kind] of fields) {
    if (Array.isArray(kind)) {
      nativeArray(o[key], Uint8Array.prototype, kind[1], 1048576);
      const b = new Uint8Array(kind[1]);
      Uint8Array.prototype.set.call(b, o[key]);
      out[key] = b;
    } else if (kind === "f32" || kind === "f64") {
      const n = o[key];
      if (typeof n !== "number" || kind === "f32" && !Number.isNaN(n) && !Object.is(Math.fround(n), n))
        throw new TmsiSdkError("format");
      out[key] = n;
    } else if (typeof kind === "string" && Object.hasOwn(structures, kind)) {
      out[key] = nativeStructure(
        o[key],
        structures[kind].fields,
        structures,
        depth + 1
      );
    } else {
      const bounds = numeric[kind];
      if (!bounds) throw new TmsiSdkError("format");
      out[key] = sdkInteger(o[key], bounds[0], bounds[1]);
    }
  }
  return out;
}
var decoder = new TextDecoder("windows-1252", { fatal: true });
function nativeText(bytes) {
  const end = bytes.indexOf(0);
  try {
    return decoder.decode(end < 0 ? bytes : bytes.subarray(0, end));
  } catch {
    return null;
  }
}

// src/integrations/tmsi/saga/snapshot.ts
function snapshotTmsiSagaStructure(input, name) {
  return nativeStructure(
    input,
    sagaStructures[name].fields,
    sagaStructures
  );
}
function validateTmsiSagaDescriptor(input) {
  const d = sdkObject(input, ["status", "configuration", "channels"]), status = snapshotTmsiSagaStructure(d.status, "TMSiDevStatReport"), configuration = snapshotTmsiSagaStructure(
    d.configuration,
    "TMSiDevGetConfig"
  ), channels = sdkArray(d.channels, 1, 256).map(
    (c) => snapshotTmsiSagaStructure(c, "TMSiDevChDesc")
  );
  if (status.NrOfChannels !== channels.length || configuration.NrOfChannels !== channels.length || status.DRSerialNr !== configuration.DRSerialNumber || configuration.BaseSampleRateHz === 0 || Number(status.NrOfBatteries) > 16)
    throw new TmsiSdkError("metadata");
  for (const ch of channels)
    for (const field of ["ChanDivider", "ImpDivider"])
      if (Number(ch[field]) < -1 || Number(ch[field]) > 31)
        throw new TmsiSdkError("metadata");
  return { status, configuration, channels };
}
function sagaMetadata(input, expected) {
  const m = sdkObject(input, [
    "profile",
    "source",
    "mode",
    "descriptor",
    "activeChannelIndices"
  ]);
  if (m.profile !== "tmsi-saga-python-interface-5.3.0.0-c" || !["signal", "impedance"].includes(m.mode))
    throw new TmsiSdkError("metadata");
  const source = sdkSource(m.source);
  if (expected) sdkSameSource(source, expected);
  const descriptor = validateTmsiSagaDescriptor(
    m.descriptor
  ), indices = sdkArray(m.activeChannelIndices, 1, 256).map(
    (i) => sdkInteger(i, 0, descriptor.channels.length - 1)
  ), expectedIndices = descriptor.channels.flatMap(
    (ch, i) => ch[m.mode === "signal" ? "ChanDivider" : "ImpDivider"] >= 0 ? [i] : []
  );
  if (indices.length !== expectedIndices.length || indices.some((i, k) => i !== expectedIndices[k]))
    throw new TmsiSdkError("metadata");
  return {
    profile: m.profile,
    source,
    mode: m.mode,
    descriptor,
    activeChannelIndices: indices
  };
}
function copyNativeChunk(input, metadata, limits = {}, previousSequence) {
  const l = sdkLimits(limits), v = sdkObject(input, [
    "source",
    "sequence",
    "receivedTimeNs",
    "sampleCount",
    "dataType",
    "samples"
  ]), source = sdkSource(v.source);
  sdkSameSource(source, metadata.source);
  const sequence = sdkInteger(v.sequence, 0, Number.MAX_SAFE_INTEGER), count = sdkInteger(v.sampleCount, 1, l.maxSamples), width = metadata.activeChannelIndices.length, values = sdkInteger(width * count, 1, l.maxValues);
  if (previousSequence !== void 0 && sequence <= previousSequence)
    throw new TmsiSdkError("sequence");
  if (typeof v.receivedTimeNs !== "bigint" || v.receivedTimeNs < 0n || v.receivedTimeNs > 18446744073709551615n || v.dataType !== (metadata.mode === "signal" ? 1 : 2))
    throw new TmsiSdkError("format");
  nativeArray(v.samples, Float32Array.prototype, values, l.maxRetainedBytes);
  if (values * 8 > l.maxRetainedBytes) throw new TmsiSdkError("capacity");
  const samples = new Float32Array(values);
  Float32Array.prototype.set.call(samples, v.samples);
  return {
    source,
    sequence,
    receivedTimeNs: v.receivedTimeNs,
    sampleCount: count,
    dataType: v.dataType,
    samples
  };
}
function snapshotTmsiSagaNativeChunk(input, metadata, limits = {}, previousSequence) {
  return copyNativeChunk(
    input,
    sagaMetadata(metadata),
    limits,
    previousSequence
  );
}
function snapshotTmsiSagaChunk(input, metadata, limits = {}, previousSequence) {
  metadata = sagaMetadata(metadata);
  const frame = copyNativeChunk(input, metadata, limits, previousSequence), { samples, sampleCount: count } = frame, width = metadata.activeChannelIndices.length;
  const sampleWords = new Uint32Array(samples.buffer), rows = Array.from({ length: width }, () => new Float32Array(count)), words = rows.map((row) => new Uint32Array(row.buffer));
  for (let i = 0, k = 0; i < count; i++)
    for (let j = 0; j < width; j++, k++) words[j][i] = sampleWords[k];
  return { ...frame, metadata, rows, words };
}
function sagaText(bytes) {
  return nativeText(bytes);
}

// src/integrations/tmsi/saga/configuration.ts
function createTmsiSagaConfiguration(descriptor, choices) {
  const d = validateTmsiSagaDescriptor(descriptor), v = sdkObject(choices, [
    "PinKey",
    "StoreAsDefault",
    "PerformFactoryReset",
    "WebIfCtrl",
    "SetBaseSampleRateHz",
    "SetConfiguredInterface",
    "SetTriggers",
    "SetRefMethod",
    "SetAutoRefMethod",
    "SetDRSyncOutDiv",
    "DRSyncOutDutyCycl",
    "SetRepairLogging"
  ]);
  for (const k of [
    "PinKey",
    "StoreAsDefault",
    "PerformFactoryReset",
    "WebIfCtrl"
  ])
    if (!Object.hasOwn(v, k)) throw new TmsiSdkError("input");
  const c = d.configuration;
  const configuration = snapshotTmsiSagaStructure(
    {
      DRSerialNumber: c.DRSerialNumber,
      NrOfChannels: c.NrOfChannels,
      SetBaseSampleRateHz: c.BaseSampleRateHz,
      SetConfiguredInterface: c.ConfiguredInterface,
      SetTriggers: c.TriggersEnabled,
      SetRefMethod: c.RefMethod,
      SetAutoRefMethod: c.AutoRefMethod,
      SetDRSyncOutDiv: c.DRSyncOutDiv,
      DRSyncOutDutyCycl: c.DRSyncOutDutyCycl,
      SetRepairLogging: c.RepairLogging,
      ...v
    },
    "TMSiDevSetConfig"
  );
  const channels = d.channels.map(
    (c2, ChanNr) => snapshotTmsiSagaStructure(
      { ChanNr, ChanDivider: c2.ChanDivider, AltChanName: c2.AltChanName },
      "TMSiDevSetChCfg"
    )
  );
  return { configuration, channels };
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

// src/integrations/tmsi/saga/device.ts
var claimed = /* @__PURE__ */ new WeakSet();
function tmsiSagaSourceDevice(selection, input) {
  const rawSelection = sdkObject(selection, ["eeg", "emg", "ecg", "eog"]), s = {}, used = /* @__PURE__ */ new Set();
  for (const [key, values] of Object.entries(rawSelection))
    s[key] = sdkArray(values, 1, 256).map((v) => {
      const n = sdkInteger(v, 0, 255);
      if (used.has(n)) throw new TmsiSdkError("input");
      used.add(n);
      return n;
    });
  const o = sdkObject(input, [
    "source",
    "connect",
    "emptyPollMs",
    "maxEmptyPollMs",
    "maxSamples",
    "maxValues",
    "maxRetainedBytes"
  ]), source = sdkSource(o.source), connect = input.connect;
  if (typeof connect !== "function") throw new TmsiSdkError("input");
  const limits = sdkLimits(
    Object.fromEntries(
      Object.entries(o).filter(
        ([k]) => ["maxSamples", "maxValues", "maxRetainedBytes"].includes(k)
      )
    )
  );
  const states = /* @__PURE__ */ new WeakMap();
  const state = (c) => {
    const st = states.get(c);
    if (!st) throw new TmsiSdkError("metadata");
    return st;
  };
  const read = async (c) => {
    const chunk = await c.read();
    if (chunk === null) return null;
    const st = state(c), r = snapshotTmsiSagaChunk(chunk, st.metadata, limits, st.sequence);
    st.sequence = r.sequence;
    return r;
  };
  const routes = {
    profile: {
      read: async (c) => {
        const m = structuredClone(state(c).metadata);
        return { profile: m, metadata: m };
      },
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
            receivedTimeNs: r.receivedTimeNs,
            clock: "host-monotonic-receipt-no-utc",
            unit: "device-native",
            channels: s[metric].map((channelIndex) => {
              const row = r.metadata.activeChannelIndices.indexOf(channelIndex), descriptor = r.metadata.descriptor.channels[channelIndex];
              return {
                channelIndex,
                name: sagaText(descriptor.AltChanName),
                declaredUnit: sagaText(descriptor.UnitName),
                sampleRateHz: Math.floor(
                  r.metadata.descriptor.configuration.BaseSampleRateHz / 2 ** descriptor.ChanDivider
                ),
                descriptor,
                values: r.rows[row],
                words: r.words[row]
              };
            })
          };
        }
      };
  return pullDevice({
    id: "tmsi:saga-c",
    transport: "native",
    emptyPollMs: input.emptyPollMs,
    maxEmptyPollMs: input.maxEmptyPollMs,
    connect: async (setup, signal) => {
      sdkObject(setup, []);
      const c = await connect(signal);
      if (!c || typeof c !== "object" || c.closed || claimed.has(c) || typeof c.read !== "function" || typeof c.close !== "function" || !c.ready || typeof c.ready.then !== "function")
        throw new TmsiSdkError("ownership");
      claimed.add(c);
      return c;
    },
    validate: async (c) => {
      sdkSameSource(sdkSource(c.source), source);
      const ready = sdkObject(await c.ready, ["metadata"]), metadata = sagaMetadata(ready.metadata, source);
      if (used.size && metadata.mode !== "signal") throw new TmsiSdkError("metadata");
      for (const i of used) {
        const ch = metadata.descriptor.channels[i];
        if (!metadata.activeChannelIndices.includes(i) || !ch || ![1, 2].includes(ch.ChannelType))
          throw new TmsiSdkError("metadata");
      }
      states.set(c, { metadata });
    },
    routes
  });
}
export {
  createTmsiSagaConfiguration,
  snapshotTmsiSagaChunk,
  snapshotTmsiSagaNativeChunk,
  snapshotTmsiSagaStructure,
  tmsiSagaSourceDevice,
  validateTmsiSagaDescriptor
};
