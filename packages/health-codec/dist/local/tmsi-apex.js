// src/integrations/tmsi/apex/abi-schema.ts
var apexStructures = {
  TMSiDevList: {
    pack: 1,
    fields: [
      ["TMSiDeviceID", "u16"],
      ["SerialNumberDataRecorder", "u32"],
      ["PairingStatus", "u8"],
      ["SerialNumberDongle", "u32"]
    ]
  },
  TMSiDongleList: {
    pack: 1,
    fields: [
      ["TMSiDongleID", "u16"],
      ["SerialNumber", "u32"]
    ]
  },
  TMSiDevInfoReport: {
    pack: 1,
    fields: [
      ["SerialNumber", "u32"],
      ["DevID", "u16"],
      ["APIVersion", "u16"],
      ["APIVersionString", ["char", 18]],
      ["FWMCUVersion", "u16"],
      ["FWMCUVersionString", ["char", 18]],
      ["FWBTPCVersion", "u16"],
      ["FWBTPCVersionString", ["char", 18]],
      ["FWBTSensorVersion", "u16"],
      ["FWBTSensorVersionString", ["char", 18]],
      ["NrOfHWChannels", "u16"],
      ["NrOfChannels", "u16"],
      ["NrOfImpChannels", "u16"],
      ["NrOfCyclingStates", "u16"],
      ["DeviceName", ["char", 18]]
    ]
  },
  TMSiDevPowerStatus: {
    pack: 1,
    fields: [
      ["BatTemp", "i16"],
      ["BatVoltage", "i16"],
      ["BatRemainingCapacity", "i16"],
      ["BatFullChargeCapacity", "i16"],
      ["BatAverageCurrent", "i16"],
      ["BatTimeToEmpty", "i16"],
      ["BatStateOfCharge", "i16"],
      ["BatStateOfHealth", "i16"],
      ["BatCycleCount", "i16"],
      ["ChargeStatus", "i16"],
      ["ExternalPowerState", "i16"]
    ]
  },
  TMSiTime: {
    pack: 1,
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
  TMSiInterfaceStatus: {
    pack: 1,
    fields: [
      ["InterfaceControl", "i8"],
      ["InterfaceStatus", "i8"]
    ]
  },
  TMSiDevSamplingCfg: {
    pack: 1,
    fields: [
      ["BaseSampleRate", "u16"],
      ["ImpedanceLimit", "i16"],
      ["LiveImpedance", "i8"]
    ]
  },
  TMSiDevChanRef: {
    pack: 1,
    fields: [
      ["ChanIdx", "u16"],
      ["ChanRefStatus", "i8"]
    ]
  },
  TMSiSampleMetadataHeader: {
    pack: 1,
    fields: [
      ["BaseFS", "u16"],
      ["NrOfChannels", "u16"],
      ["NrOfCyclingStates", "u16"],
      ["Interface", "i8"]
    ]
  },
  TMSiChannelMetadata: {
    pack: 1,
    fields: [
      ["ChanIdx", "u16"],
      ["ChannelType", "u16"],
      ["ChannelFormat", "u16"],
      ["ChanDivider", "i16"],
      ["ImpDivider", "i16"],
      ["ChannelBandWidth", "i32"],
      ["Unitconva", "f32"],
      ["Unitconvb", "f32"],
      ["Exp", "i16"],
      ["UnitName", ["char", 10]],
      ["ChanName", ["char", 10]],
      ["AltChanName", ["char", 10]]
    ]
  },
  TMSiCyclingStateMetadata: {
    pack: 1,
    fields: [
      ["CyclingIdx", "u16"],
      ["ST1Format", "u16"],
      ["ST2Format", "u16"],
      ["ST1Unitconva", "f32"],
      ["ST1Unitconvb", "f32"],
      ["ST2Unitconva", "f32"],
      ["ST2Unitconvb", "f32"],
      ["ST1Exp", "i16"],
      ["ST2Exp", "i16"],
      ["ST1UnitName", ["char", 10]],
      ["ST1ChanName", ["char", 10]],
      ["ST1AltChanName", ["char", 10]],
      ["ST2UnitName", ["char", 10]],
      ["ST2ChanName", ["char", 10]],
      ["ST2AltChanName", ["char", 10]]
    ]
  },
  TMSiImpedanceMetadata: {
    pack: 1,
    fields: [
      ["ChanIdx", "u16"],
      ["ChanName", ["char", 10]],
      ["ImpedanceReUnit", ["char", 10]],
      ["ImpedanceImUnit", ["char", 10]]
    ]
  },
  TMSiImpedanceSample: {
    pack: 1,
    fields: [
      ["ChanIdx", "u16"],
      ["ImpedanceRe", "i16"],
      ["ImpedanceIm", "i16"]
    ]
  },
  TMSiDevSampleRequest: {
    pack: 1,
    fields: [
      ["StartStop", "i8"],
      ["DisableLiveImp", "i8"],
      ["DisableAvrRefCalc", "i8"]
    ]
  },
  TMSiDevImpedanceRequest: {
    pack: 1,
    fields: [["StartStop", "i8"]]
  },
  TMSiDevCardStatus: {
    pack: 1,
    fields: [
      ["NrOfRecordings", "u16"],
      ["TotalSpace", "u32"],
      ["AvailableSpace", "u32"]
    ]
  },
  TMSiDeviceDriverVersionInfo: {
    pack: 1,
    fields: [
      ["DllVersion", "u32"],
      ["DllVersionString", ["char", 18]],
      ["LibUsbVersion", "u32"],
      ["LibUsbVersionString", ["char", 18]]
    ]
  },
  TMSiDevChName: {
    pack: 1,
    fields: [
      ["ChanIdx", "u16"],
      ["ChanName", ["char", 10]]
    ]
  },
  TMSiDevAltChName: {
    pack: 1,
    fields: [
      ["ChanIdx", "u16"],
      ["AltChanName", ["char", 10]]
    ]
  },
  TMSiDevCardRecCfg: {
    pack: 1,
    fields: [
      ["ProtoVer", "i16"],
      ["FileType", "i16"],
      ["StartControl", "i16"],
      ["EndControl", "i32"],
      ["StorageStatus", "i32"],
      ["InitIdentifier", "i32"],
      ["PrefixFileName", ["char", 16]],
      ["StartTime", "TMSiTime"],
      ["StopTime", "TMSiTime"],
      ["PreImp", "i16"],
      ["PreImpSec", "i16"],
      ["UserString1", ["char", 64]],
      ["UserString2", ["char", 64]]
    ]
  },
  TMSiDevCardFileInfo: {
    pack: 1,
    fields: [
      ["RecFileID", "u16"],
      ["RecFileName", ["char", 32]],
      ["StartTime", "TMSiTime"],
      ["StopTime", "TMSiTime"]
    ]
  },
  TMSiFileMetadataHeader: {
    pack: 1,
    fields: [
      ["BaseFS", "u16"],
      ["NrOfChannels", "u16"],
      ["NrOfCyclingStates", "u16"],
      ["NrOfImpReportChannels", "u16"],
      ["Interface", "i8"]
    ]
  },
  TMSiDevCardFileDetails: {
    pack: 1,
    fields: [
      ["RecFileID", "u16"],
      ["StorageStatus", "i32"],
      ["NumberOfSamples", "u32"],
      ["RecFileName", ["char", 32]],
      ["StartTime", "TMSiTime"],
      ["StopTime", "TMSiTime"],
      ["ImpAvailable", "i16"],
      ["UserString1", ["char", 64]],
      ["UserString2", ["char", 64]]
    ]
  },
  TMSiDevImpReportMetadata: {
    pack: 1,
    fields: [
      ["NrOfImpReportChannels", "u16"],
      ["ImpedanceReUnit", ["char", 10]],
      ["ImpedanceImUnit", ["char", 10]]
    ]
  },
  TMSiDevImpReport: {
    pack: 1,
    fields: [
      ["ChanIdx", "u16"],
      ["ChanName", ["char", 10]],
      ["ImpedanceRe", "i16"],
      ["ImpedanceIm", "i16"]
    ]
  },
  TMSiDevSetCardFileReq: {
    pack: 1,
    fields: [
      ["StartStop", "u16"],
      ["RecFileID", "u16"],
      ["StartCounter", "u32"],
      ["NumberOfSamples", "u32"]
    ]
  },
  TMSiEvent: {
    pack: 1,
    fields: [
      ["EventID", "u32"],
      ["Code", "u32"],
      ["TMSiDeviceID", "u16"],
      ["TMSiDongleID", "u16"]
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

// src/integrations/tmsi/apex/snapshot.ts
function snapshotTmsiApexStructure(value, name) {
  return nativeStructure(
    value,
    apexStructures[name].fields,
    apexStructures
  );
}
function validateTmsiApexDescriptor(input) {
  const d = sdkObject(input, [
    "info",
    "configuration",
    "header",
    "channels",
    "cyclingStates",
    "references",
    "impedanceChannels"
  ]);
  const info = snapshotTmsiApexStructure(d.info, "TMSiDevInfoReport"), configuration = snapshotTmsiApexStructure(
    d.configuration,
    "TMSiDevSamplingCfg"
  ), header = snapshotTmsiApexStructure(d.header, "TMSiSampleMetadataHeader");
  const channels = sdkArray(d.channels, 1, 256).map(
    (v) => snapshotTmsiApexStructure(v, "TMSiChannelMetadata")
  ), cyclingStates = sdkArray(d.cyclingStates, 0, 256).map(
    (v) => snapshotTmsiApexStructure(v, "TMSiCyclingStateMetadata")
  ), references = sdkArray(d.references, 0, 256).map(
    (v) => snapshotTmsiApexStructure(v, "TMSiDevChanRef")
  ), impedanceChannels = sdkArray(d.impedanceChannels, 0, 256).map(
    (v) => snapshotTmsiApexStructure(v, "TMSiImpedanceMetadata")
  );
  if (info.NrOfChannels !== channels.length || header.NrOfChannels !== channels.length || header.NrOfCyclingStates !== cyclingStates.length || info.NrOfImpChannels !== impedanceChannels.length || header.BaseFS === 0)
    throw new TmsiSdkError("metadata");
  for (const rows of [channels, references, impedanceChannels])
    if (new Set(rows.map((r) => r.ChanIdx)).size !== rows.length)
      throw new TmsiSdkError("metadata");
  if (new Set(cyclingStates.map((r) => r.CyclingIdx)).size !== cyclingStates.length)
    throw new TmsiSdkError("metadata");
  for (const c of channels)
    for (const field of ["ChanDivider", "ImpDivider"])
      if (c[field] < -1 || c[field] > 31) throw new TmsiSdkError("metadata");
  return {
    info,
    configuration,
    header,
    channels,
    cyclingStates,
    references,
    impedanceChannels
  };
}
function apexMetadata(input, expected) {
  const m = sdkObject(input, ["profile", "source", "mode", "descriptor"]);
  if (m.profile !== "tmsi-apex-python-interface-5.3.0.0-c" || !["signal", "impedance"].includes(m.mode))
    throw new TmsiSdkError("metadata");
  const source = sdkSource(m.source);
  if (expected) sdkSameSource(source, expected);
  return {
    profile: m.profile,
    source,
    mode: m.mode,
    descriptor: validateTmsiApexDescriptor(m.descriptor)
  };
}
function copyFrame(input, m, limits, previous) {
  const l = sdkLimits(limits), signal = m.mode === "signal", v = sdkObject(input, [
    "source",
    "sequence",
    "receivedTimeNs",
    "sampleCount",
    "mode",
    ...signal ? ["dataType", "samples"] : ["recordsPerSet", "packedRecords"]
  ]), source = sdkSource(v.source);
  sdkSameSource(source, m.source);
  const sequence = sdkInteger(v.sequence, 0, Number.MAX_SAFE_INTEGER), sampleCount = sdkInteger(v.sampleCount, 1, l.maxSamples), width = signal ? m.descriptor.channels.length : m.descriptor.impedanceChannels.length, values = sdkInteger(width * sampleCount, 1, l.maxValues);
  if (previous !== void 0 && sequence <= sdkInteger(previous, 0, Number.MAX_SAFE_INTEGER))
    throw new TmsiSdkError("sequence");
  if (v.mode !== m.mode || typeof v.receivedTimeNs !== "bigint" || v.receivedTimeNs < 0n || v.receivedTimeNs > 18446744073709551615n)
    throw new TmsiSdkError("format");
  const base = {
    source,
    sequence,
    receivedTimeNs: v.receivedTimeNs,
    sampleCount
  };
  if (signal) {
    if (v.dataType !== 1) throw new TmsiSdkError("format");
    nativeArray(v.samples, Float32Array.prototype, values, l.maxRetainedBytes);
    if (values * 8 > l.maxRetainedBytes) throw new TmsiSdkError("capacity");
    const samples = new Float32Array(values);
    Float32Array.prototype.set.call(samples, v.samples);
    return { ...base, mode: "signal", dataType: 1, samples };
  }
  if (v.recordsPerSet !== width) throw new TmsiSdkError("format");
  nativeArray(
    v.packedRecords,
    Uint8Array.prototype,
    values * 6,
    l.maxRetainedBytes
  );
  if (values * 13 > l.maxRetainedBytes) throw new TmsiSdkError("capacity");
  const packedRecords = new Uint8Array(values * 6);
  Uint8Array.prototype.set.call(packedRecords, v.packedRecords);
  return { ...base, mode: "impedance", recordsPerSet: width, packedRecords };
}
function snapshotTmsiApexNativeChunk(input, metadata, limits = {}, previous) {
  return copyFrame(input, apexMetadata(metadata), limits, previous);
}
function snapshotTmsiApexChunk(input, metadata, limits = {}, previous) {
  const m = apexMetadata(metadata), r = copyFrame(input, m, limits, previous);
  if (r.mode === "signal") {
    const width = m.descriptor.channels.length, rows = Array.from(
      { length: width },
      () => new Float32Array(r.sampleCount)
    ), words = rows.map((row) => new Uint32Array(row.buffer)), source = new Uint32Array(r.samples.buffer);
    for (let i = 0, k = 0; i < r.sampleCount; i++)
      for (let j = 0; j < width; j++, k++) words[j][i] = source[k];
    return { ...r, metadata: m, rows, words };
  }
  const n = r.sampleCount * r.recordsPerSet, channelIndices = new Uint16Array(n), real = new Int16Array(n), imaginary = new Int16Array(n), knownMetadata = new Uint8Array(n), known = new Set(m.descriptor.impedanceChannels.map((c) => c.ChanIdx)), view = new DataView(r.packedRecords.buffer);
  for (let i = 0; i < n; i++) {
    const k = i * 6;
    channelIndices[i] = view.getUint16(k, true);
    real[i] = view.getInt16(k + 2, true);
    imaginary[i] = view.getInt16(k + 4, true);
    knownMetadata[i] = Number(known.has(channelIndices[i]));
  }
  return {
    ...r,
    metadata: m,
    records: { channelIndices, real, imaginary, knownMetadata }
  };
}

// src/integrations/tmsi/apex/recording.ts
function validateTmsiApexRecordingDescriptor(input) {
  const d = sdkObject(input, [
    "header",
    "details",
    "channels",
    "cyclingStates",
    "impedanceMetadata",
    "impedanceReports"
  ]);
  const header = snapshotTmsiApexStructure(d.header, "TMSiFileMetadataHeader"), details = snapshotTmsiApexStructure(d.details, "TMSiDevCardFileDetails"), impedanceMetadata = snapshotTmsiApexStructure(
    d.impedanceMetadata,
    "TMSiDevImpReportMetadata"
  );
  const channels = sdkArray(d.channels, 1, 256).map(
    (v) => snapshotTmsiApexStructure(v, "TMSiChannelMetadata")
  ), cyclingStates = sdkArray(d.cyclingStates, 0, 256).map(
    (v) => snapshotTmsiApexStructure(v, "TMSiCyclingStateMetadata")
  ), impedanceReports = sdkArray(d.impedanceReports, 0, 256).map(
    (v) => snapshotTmsiApexStructure(v, "TMSiDevImpReport")
  );
  if (!header.BaseFS || header.NrOfChannels !== channels.length || header.NrOfCyclingStates !== cyclingStates.length || header.NrOfImpReportChannels !== impedanceReports.length || impedanceMetadata.NrOfImpReportChannels !== impedanceReports.length || new Set(channels.map((c) => c.ChanIdx)).size !== channels.length || new Set(cyclingStates.map((c) => c.CyclingIdx)).size !== cyclingStates.length)
    throw new TmsiSdkError("metadata");
  for (const c of channels)
    for (const k of ["ChanDivider", "ImpDivider"])
      if (c[k] < -1 || c[k] > 31) throw new TmsiSdkError("metadata");
  return {
    header,
    details,
    channels,
    cyclingStates,
    impedanceMetadata,
    impedanceReports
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

// src/integrations/tmsi/apex/device.ts
var claimed = /* @__PURE__ */ new WeakSet();
function tmsiApexSourceDevice(selection, input) {
  const selected = sdkObject(selection, ["eeg", "emg", "ecg", "eog"]), s = {}, used = /* @__PURE__ */ new Set();
  for (const [k, v] of Object.entries(selected))
    s[k] = sdkArray(v, 1, 256).map((n) => {
      const id = sdkInteger(n, 0, 65535);
      if (used.has(id)) throw new TmsiSdkError("input");
      used.add(id);
      return id;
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
  ), states = /* @__PURE__ */ new WeakMap(), state = (c) => {
    const st = states.get(c);
    if (!st) throw new TmsiSdkError("metadata");
    return st;
  };
  const read = async (c) => {
    const chunk = await c.read();
    if (chunk === null) return null;
    const st = state(c), r = snapshotTmsiApexChunk(chunk, st.metadata, limits, st.sequence);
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
          if ("profile" in r || r.mode !== "signal") return void 0;
          return {
            metric,
            source: r.source,
            sequence: r.sequence,
            sampleCount: r.sampleCount,
            receivedTimeNs: r.receivedTimeNs,
            clock: "host-monotonic-receipt-no-utc",
            unit: "device-native",
            channels: s[metric].map((channelIndex) => {
              const i = r.metadata.descriptor.channels.findIndex(
                (c) => c.ChanIdx === channelIndex
              ), d = r.metadata.descriptor.channels[i];
              return {
                channelIndex,
                name: nativeText(d.AltChanName),
                declaredUnit: nativeText(d.UnitName),
                sampleRateHz: Math.floor(
                  r.metadata.descriptor.header.BaseFS / 2 ** d.ChanDivider
                ),
                descriptor: d,
                values: r.rows[i],
                words: r.words[i]
              };
            })
          };
        }
      };
  return pullDevice({
    id: "tmsi:apex-c",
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
      const r = sdkObject(await c.ready, ["metadata"]), m = apexMetadata(r.metadata, source);
      if (used.size && m.mode !== "signal") throw new TmsiSdkError("metadata");
      for (const id of used) {
        const ch = m.descriptor.channels.find((c2) => c2.ChanIdx === id);
        if (!ch || ch.ChanDivider < 0 || ![1, 2].includes(ch.ChannelType))
          throw new TmsiSdkError("metadata");
      }
      states.set(c, { metadata: m });
    },
    routes
  });
}
export {
  snapshotTmsiApexChunk,
  snapshotTmsiApexNativeChunk,
  snapshotTmsiApexStructure,
  tmsiApexSourceDevice,
  validateTmsiApexDescriptor,
  validateTmsiApexRecordingDescriptor
};
