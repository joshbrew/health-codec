// src/integrations/teslasuit/reader.ts
import { snapshotNativeRecord } from "./native-record.js";

// src/local/haptics-request.ts
function assertHapticsSignal(value, error) {
  if (value === void 0) return;
  const s = value;
  if (!s || typeof s.aborted !== "boolean" || typeof s.addEventListener !== "function" || typeof s.removeEventListener !== "function")
    throw error();
}
function hapticsFields(input, keys, error) {
  if (!input || typeof input !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(input)))
    throw error();
  const out = /* @__PURE__ */ Object.create(null);
  for (const key of Reflect.ownKeys(input)) {
    const d = Object.getOwnPropertyDescriptor(input, key);
    if (typeof key !== "string" || !keys.includes(key) || !d.enumerable || !("value" in d))
      throw error();
    out[key] = d.value;
  }
  return out;
}

// src/integrations/teslasuit/schema.ts
var teslasuitDocumentationSnapshot = "2026-11-03";
var teslasuitEnums = {
  "TsBoneIndex": {
    "TsBoneIndex_Hips": 0,
    "TsBoneIndex_LeftUpperLeg": 1,
    "TsBoneIndex_RightUpperLeg": 2,
    "TsBoneIndex_LeftLowerLeg": 3,
    "TsBoneIndex_RightLowerLeg": 4,
    "TsBoneIndex_LeftFoot": 5,
    "TsBoneIndex_RightFoot": 6,
    "TsBoneIndex_Spine": 7,
    "TsBoneIndex_Chest": 8,
    "TsBoneIndex_UpperSpine": 9,
    "TsBoneIndex_Neck": 10,
    "TsBoneIndex_Head": 11,
    "TsBoneIndex_LeftShoulder": 12,
    "TsBoneIndex_RightShoulder": 13,
    "TsBoneIndex_LeftUpperArm": 14,
    "TsBoneIndex_RightUpperArm": 15,
    "TsBoneIndex_LeftLowerArm": 16,
    "TsBoneIndex_RightLowerArm": 17,
    "TsBoneIndex_LeftHand": 18,
    "TsBoneIndex_RightHand": 19,
    "TsBoneIndex_LeftThumbProximal": 20,
    "TsBoneIndex_LeftThumbIntermediate": 21,
    "TsBoneIndex_LeftThumbDistal": 22,
    "TsBoneIndex_LeftIndexProximal": 23,
    "TsBoneIndex_LeftIndexIntermediate": 24,
    "TsBoneIndex_LeftIndexDistal": 25,
    "TsBoneIndex_LeftMiddleProximal": 26,
    "TsBoneIndex_LeftMiddleIntermediate": 27,
    "TsBoneIndex_LeftMiddleDistal": 28,
    "TsBoneIndex_LeftRingProximal": 29,
    "TsBoneIndex_LeftRingIntermediate": 30,
    "TsBoneIndex_LeftRingDistal": 31,
    "TsBoneIndex_LeftLittleProximal": 32,
    "TsBoneIndex_LeftLittleIntermediate": 33,
    "TsBoneIndex_LeftLittleDistal": 34,
    "TsBoneIndex_RightThumbProximal": 35,
    "TsBoneIndex_RightThumbIntermediate": 36,
    "TsBoneIndex_RightThumbDistal": 37,
    "TsBoneIndex_RightIndexProximal": 38,
    "TsBoneIndex_RightIndexIntermediate": 39,
    "TsBoneIndex_RightIndexDistal": 40,
    "TsBoneIndex_RightMiddleProximal": 41,
    "TsBoneIndex_RightMiddleIntermediate": 42,
    "TsBoneIndex_RightMiddleDistal": 43,
    "TsBoneIndex_RightRingProximal": 44,
    "TsBoneIndex_RightRingIntermediate": 45,
    "TsBoneIndex_RightRingDistal": 46,
    "TsBoneIndex_RightLittleProximal": 47,
    "TsBoneIndex_RightLittleIntermediate": 48,
    "TsBoneIndex_RightLittleDistal": 49,
    "TsBoneIndex_BonesCount": 50
  },
  "TsBiomechanicalIndex": {
    "TsBiomechanicalIndex_PelvisTilt": 0,
    "TsBiomechanicalIndex_PelvisList": 1,
    "TsBiomechanicalIndex_PelvisRotation": 2,
    "TsBiomechanicalIndex_HipFlexExtR": 3,
    "TsBiomechanicalIndex_HipAddAbdR": 4,
    "TsBiomechanicalIndex_HipRotR": 5,
    "TsBiomechanicalIndex_KneeFlexExtR": 6,
    "TsBiomechanicalIndex_AnkleFlexExtR": 7,
    "TsBiomechanicalIndex_AnkleProSupR": 8,
    "TsBiomechanicalIndex_HipFlexExtL": 9,
    "TsBiomechanicalIndex_HipAddAbdL": 10,
    "TsBiomechanicalIndex_HipRotL": 11,
    "TsBiomechanicalIndex_KneeFlexExtL": 12,
    "TsBiomechanicalIndex_AnkleFlexExtL": 13,
    "TsBiomechanicalIndex_AnkleProSupL": 14,
    "TsBiomechanicalIndex_ElbowFlexExtR": 15,
    "TsBiomechanicalIndex_ForearmProSupR": 16,
    "TsBiomechanicalIndex_WristFlexExtR": 17,
    "TsBiomechanicalIndex_WristDeviationR": 18,
    "TsBiomechanicalIndex_ElbowFlexExtL": 19,
    "TsBiomechanicalIndex_ForearmProSupL": 20,
    "TsBiomechanicalIndex_WristFlexExtL": 21,
    "TsBiomechanicalIndex_WristDeviationL": 22,
    "TsBiomechanicalIndex_ShoulderAddAbdR": 36,
    "TsBiomechanicalIndex_ShoulderRotR": 37,
    "TsBiomechanicalIndex_ShoulderFlexExtR": 38,
    "TsBiomechanicalIndex_ShoulderAddAbdL": 39,
    "TsBiomechanicalIndex_ShoulderRotL": 40,
    "TsBiomechanicalIndex_ShoulderFlexExtL": 41
  },
  "TsProductType": {
    "TsProductType_Undefined": 0,
    "TsProductType_Suit": 1,
    "TsProductType_Glove": 2
  },
  "TsDeviceSide": {
    "TsDeviceSide_Undefined": 0,
    "TsDeviceSide_Right": 1,
    "TsDeviceSide_Left": 2
  },
  "TsDeviceEvent": {
    "TsDeviceEvent_DeviceAttached": 1,
    "TsDeviceEvent_DeviceDetached": 2
  },
  "TsDeviceEventPolicy": {
    "TsDeviceEventPolicy_Enumerate": 1
  },
  "TsForceFeedbackLockDirection": {
    "TsForceFeedbackLockDirection_Up": 1,
    "TsForceFeedbackLockDirection_Down": 2,
    "TsForceFeedbackLockDirection_Both": 3
  },
  "TsAssetType": {
    "Undefined": 0,
    "Spline": 1,
    "HapticEffect": 2,
    "Material": 3,
    "TouchSequence": 4,
    "PresetAnimation": 5,
    "SceneAnimation": 6
  },
  "TsMapping2dVersion": {
    "Undefined": 0,
    "Mapping_4_5_4": 1,
    "Mapping_4_5_5": 2,
    "Mapping_4_6_0": 3,
    "MappingLeftGlove_1_0_0": 4,
    "MappingRightGlove_1_0_0": 5,
    "Mapping_4_5_4_Legacy": 6,
    "Mapping_4_5_5_Legacy": 7,
    "Mapping_5_0_0": 8,
    "MappingLeftGlove_1_2_0": 9,
    "MappingRightGlove_1_2_0": 10,
    "Mapping_5_0_1": 11,
    "Mapping_5_0_2": 12,
    "Mapping_5_0_3": 13,
    "Mapping_4_7_0": 14,
    "MappingLeftGlove_1_3_0": 15,
    "MappingRightGlove_1_3_0": 16,
    "Mapping_4_X_Medical": 17,
    "Mapping_4_5_6": 18
  },
  "TsLayout2dType": {
    "Undefined": 0,
    "Electric": 1,
    "Temperature": 2,
    "Vibration": 3,
    "Emg": 4,
    "Ecg": 5
  },
  "TsLayout2dElementType": {
    "Undefined": 0,
    "Cell": 1,
    "Channel": 2
  },
  "TsBone2dSide": {
    "Undefined": 0,
    "Front": 1,
    "Back": 2
  },
  "TsHapticParamType": {
    "Undefined": 0,
    "Period": 1,
    "Amplitude": 2,
    "PulseWidth": 3,
    "Temperature": 4
  }
};
for (const value of Object.values(teslasuitEnums)) Object.freeze(value);
Object.freeze(teslasuitEnums);
var teslasuitRecordSchema = {
  "TsVersion": {
    "major": "uint32",
    "minor": "uint32",
    "patch": "uint32",
    "build": "uint32"
  },
  "TsDevice": {
    "uuid": "bytes16"
  },
  "TsVec2f": {
    "x": "float32",
    "y": "float32"
  },
  "TsVec3f": {
    "x": "float32",
    "y": "float32",
    "z": "float32"
  },
  "TsQuat": {
    "w": "float32",
    "x": "float32",
    "y": "float32",
    "z": "float32"
  },
  "TsMocapBone": {
    "position": "TsVec3f",
    "rotation": "TsQuat"
  },
  "TsMocapSensor": {
    "quat9x": "TsQuat",
    "quat6x": "TsQuat",
    "accel": "TsVec3f",
    "gyro": "TsVec3f",
    "magn": "TsVec3f",
    "linear_accel": "TsVec3f",
    "timestamp": "uint64"
  },
  "TsForceFeedbackConfig": {
    "bone": "int32",
    "angle": "float32",
    "hardness_percent": "uint8",
    "lock_direction": "int32"
  },
  "TsHapticParam": {
    "type": "uint32",
    "value": "uint64"
  },
  "TsHapticParamMultiplier": {
    "type": "uint32",
    "value": "float32"
  },
  "TsEmgOptions": {
    "lower_bandwidth": "uint32",
    "upper_bandwidth": "uint32",
    "sampling_frequency": "uint32",
    "sample_size": "uint8"
  },
  "TsBiaConfig": {
    "channels": "uint32[]",
    "number_of_channels": "uint32",
    "start_frequency": "uint32",
    "frequency_step": "uint32",
    "number_of_steps": "uint32"
  },
  "TsComplex": {
    "real_value": "int32",
    "im_value": "int32"
  },
  "TsHrv": {
    "mean_rr": "float32",
    "sdnn": "float32",
    "sdsd": "float32",
    "rmssd": "float32",
    "sd1": "float32",
    "sd2": "float32",
    "lf_hf": "float32"
  }
};
for (const value of Object.values(teslasuitRecordSchema)) Object.freeze(value);
Object.freeze(teslasuitRecordSchema);

// src/integrations/teslasuit/reader.ts
var TeslasuitRecordError = class extends Error {
  constructor(code) {
    super(`Teslasuit record: ${code}`);
    this.code = code;
    this.name = "TeslasuitRecordError";
  }
  code;
};
var fail = (code) => {
  throw new TeslasuitRecordError(code);
};
function teslasuitDecodeLimits(input) {
  const o = hapticsFields(input, ["maxBytes", "maxValues", "maxDepth", "maxArrayLength"], () => new TeslasuitRecordError("input"));
  const bound2 = (key, fallback, max) => {
    const v = o[key] === void 0 ? fallback : o[key];
    if (!Number.isSafeInteger(v) || v < 1 || v > max) return fail("input");
    return v;
  };
  return { maxBytes: bound2("maxBytes", 1048576, 16777216), maxValues: bound2("maxValues", 65536, 1e6), maxDepth: bound2("maxDepth", 32, 64), maxArray: bound2("maxArrayLength", 4096, 65536) };
}
function checkedTeslasuitValue(type, value) {
  validate(type, value);
  return value;
}
function validate(type, value) {
  if (type === "float32") {
    if (typeof value !== "number") fail("format");
    return;
  }
  if (type === "uint64") {
    if (typeof value !== "bigint" || value < 0n || value > 18446744073709551615n) fail("format");
    return;
  }
  if (type === "int32" || type === "uint32" || type === "uint8") {
    if (!Number.isInteger(value) || value < (type === "int32" ? -2147483648 : 0) || value > (type === "int32" ? 2147483647 : type === "uint8" ? 255 : 4294967295)) fail("format");
    return;
  }
  if (type === "bytes16") {
    if (!(value instanceof Uint8Array) || value.length !== 16) fail("format");
    return;
  }
  if (type === "uint32[]") {
    if (!Array.isArray(value) && !(value instanceof Uint32Array)) return fail("format");
    for (const v of value) validate("uint32", v);
    return;
  }
  const schema = teslasuitRecordSchema[type];
  if (!schema) return fail("input");
  if (!value || typeof value !== "object" || Array.isArray(value) || ArrayBuffer.isView(value)) return fail("format");
  const record = value;
  for (const [key, field] of Object.entries(schema)) {
    if (!Object.hasOwn(record, key)) return fail("format");
    validate(field, record[key]);
  }
  if (type === "TsBiaConfig" && record.number_of_channels !== record.channels.length) fail("format");
}
function decodeTeslasuitRecord(type, input, options = {}) {
  if (typeof type !== "string" || !Object.hasOwn(teslasuitRecordSchema, type)) return fail("input");
  try {
    const { value } = snapshotNativeRecord(input, teslasuitDecodeLimits(options), fail);
    validate(type, value);
    return Object.freeze({ type, data: value, raw: Object.freeze({ documentationSnapshot: teslasuitDocumentationSnapshot, value }) });
  } catch (error) {
    if (error instanceof TeslasuitRecordError) throw error;
    return fail("format");
  }
}
function teslasuitStatusBits(status) {
  if (!Number.isInteger(status) || status < -2147483648 || status > 4294967295) return fail("input");
  return status >>> 0;
}
function classifyTeslasuitStatus(status) {
  const bits = teslasuitStatusBits(status);
  return Object.freeze({ raw: status, bits, succeeded: bits < 2147483648 });
}

// src/integrations/teslasuit/device.ts
import { callbackDevice, LocalDeviceError } from "../api/callback.js";
import { healthReading } from "../api/index.js";
import { snapshotNativeRecord as snapshotNativeRecord3 } from "./native-record.js";

// src/integrations/teslasuit/device-validation.ts
import { snapshotNativeRecord as snapshotNativeRecord2 } from "./native-record.js";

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
function utf8Length(text2) {
  let length = 0;
  for (const c of text2) {
    const n = c.codePointAt(0);
    if (n >= 55296 && n <= 57343) throw new HealthImportError("format");
    length += n < 128 ? 1 : n < 2048 ? 2 : n < 65536 ? 3 : 4;
  }
  return length;
}

// src/integrations/teslasuit/device-validation.ts
var TeslasuitDeviceError = class extends Error {
  constructor(code) {
    super(`Teslasuit device: ${code}`);
    this.code = code;
    this.name = "TeslasuitDeviceError";
  }
  code;
};
var fail2 = (code) => {
  throw new TeslasuitDeviceError(code);
};
var fields = (v, keys) => hapticsFields(v, keys, () => new TeslasuitDeviceError("input"));
function text(v) {
  if (typeof v !== "string" || !v.length || v.length > 256 || /[\x00-\x1f\x7f]/.test(v)) return false;
  try {
    utf8Length(v);
    return true;
  } catch {
    return false;
  }
}
function method(input, key) {
  for (let p = input, depth = 0; p && typeof p === "object" && depth < 8; p = Object.getPrototypeOf(p), depth++) {
    const d = Object.getOwnPropertyDescriptor(p, key);
    if (d) return "value" in d && typeof d.value === "function" ? d.value : void 0;
  }
  return void 0;
}
function object(v) {
  if (!v || typeof v !== "object" || Array.isArray(v) || ArrayBuffer.isView(v)) return fail2("format");
  return v;
}
var small = (v) => snapshotNativeRecord2(v, { maxBytes: 65536, maxValues: 4096, maxDepth: 12, maxArray: 256 }, fail2).value;
function integer(v, min, max) {
  if (!Number.isInteger(v) || v < min || v > max) return fail2("format");
  return v;
}
var u8 = (v) => integer(v, 0, 255);
var u32 = (v) => integer(v, 0, 4294967295);
var i32 = (v) => integer(v, -2147483648, 2147483647);
var f32 = (v) => {
  if (typeof v !== "number") return fail2("format");
  return v;
};
var bool = (v) => {
  if (typeof v !== "boolean") return fail2("format");
  return v;
};
var u64 = (v) => {
  if (typeof v !== "bigint" || v < 0n || v > 18446744073709551615n) return fail2("format");
  return v;
};
var typed = (Type) => (v) => {
  if (!(v instanceof Type)) return fail2("format");
  return v;
};
var group = { mocapSensors: "mocap", mocapSkeleton: "mocap", ppg: "ppg", hrv: "ppg", rawPpg: "rawPpg", emg: "emg", bia: "bia", currentFeedback: "currentFeedback", forcePositions: "forcePositions" };
var streamNames = Object.keys(group);
function streams(input) {
  const r = fields(input, streamNames);
  if (!Object.keys(r).length) return fail2("input");
  for (const [k, v] of Object.entries(r)) if (v !== "owned" && v !== "attached" || k === "bia" && v !== "attached") return fail2("input");
  for (const [a, b] of [["mocapSensors", "mocapSkeleton"], ["ppg", "hrv"]]) if (r[a] !== void 0 && r[b] !== void 0 && r[a] !== r[b]) return fail2("input");
  return Object.freeze(r);
}
function subsystemModes(s) {
  return new Map(Object.entries(s).map(([k, v]) => [group[k], v]));
}
function sameStreams(a, b) {
  let o;
  try {
    o = streams(a);
  } catch {
    return fail2("identity");
  }
  if (Object.keys(o).length !== Object.keys(b).length || Object.keys(b).some((k) => o[k] !== b[k])) return fail2("identity");
}
function sameDevice(a, b) {
  const d = checkedTeslasuitValue("TsDevice", a);
  if (d.uuid.some((v, i) => v !== b.uuid[i])) return fail2("identity");
}
function selection(input) {
  const s = fields(small(input), ["device", "productType", "deviceSide", "serial"]);
  checkedTeslasuitValue("TsDevice", s.device);
  if (![1, 2].includes(s.productType) || ![0, 1, 2].includes(s.deviceSide) || s.serial !== void 0 && !text(s.serial)) return fail2("input");
  return Object.freeze(s);
}
function sameVersion(a, b) {
  const x = checkedTeslasuitValue("TsVersion", a), y = checkedTeslasuitValue("TsVersion", b);
  if (["major", "minor", "patch", "build"].some((k) => x[k] !== y[k])) return fail2("identity");
}
function result(input, validate2) {
  const r = object(input);
  if (!Object.hasOwn(r, "value") || typeof r.status !== "number" || typeof r.available !== "boolean") return fail2("format");
  const bits = teslasuitStatusBits(r.status);
  if (!r.available) {
    if (r.value !== null) return fail2("format");
    return;
  }
  if (bits >= 2147483648) return fail2("format");
  return validate2(r.value);
}
function rows(v, key, index, unique = true) {
  if (!Array.isArray(v)) return fail2("format");
  const seen = /* @__PURE__ */ new Set();
  for (const value of v) {
    const r = object(value), id = index(r[key]);
    if (unique && seen.has(id)) return fail2("format");
    seen.add(id);
  }
  return v;
}
function ids(Type) {
  return (v) => {
    const a = typed(Type)(v);
    if (new Set(a).size !== a.length) return fail2("format");
    return a;
  };
}
var ids8 = ids(Uint8Array);
var ids32 = ids(Uint32Array);
function count(n, length) {
  if (n !== void 0 && BigInt(n) !== BigInt(length)) fail2("format");
}
function enumeration(n, indexes, list, key) {
  if (indexes === void 0) {
    if (list.length) fail2("format");
    return;
  }
  count(n, indexes.length);
  if (list.length !== indexes.length || list.some((r, i) => r[key] !== indexes[i])) fail2("format");
}
function arrayResult(input, Type, size) {
  const a = result(input, typed(Type));
  if (a !== void 0) {
    if (size === void 0) return fail2("format");
    count(size, a.length);
  }
}
function streamData(kind, input) {
  const d = object(input);
  if (kind === "mocapSensors") {
    for (const r of rows(d.sensors, "index", i32)) result(r.sensor, (v) => checkedTeslasuitValue("TsMocapSensor", v));
  } else if (kind === "mocapSkeleton") {
    for (const r of rows(d.bones, "index", i32)) result(r.bone, (v) => checkedTeslasuitValue("TsMocapBone", v));
    for (const r of rows(d.biomechanical_angles, "index", i32)) result(r.angle, f32);
    result(d.foot_contacts, (v) => {
      const f = object(v);
      i32(f.left_foot);
      i32(f.right_foot);
      return f;
    });
  } else if (kind === "ppg" || kind === "rawPpg" || kind === "emg") {
    const n = result(d.number_of_nodes, u8), indexes = result(d.node_indexes, ids8), list = rows(d.nodes, "node_index", u8);
    enumeration(n, indexes, list, "node_index");
    if (kind === "emg") result(d.options, (v) => checkedTeslasuitValue("TsEmgOptions", v));
    for (const r of list) {
      if (kind === "ppg") {
        result(r.heart_rate, u32);
        result(r.is_heart_rate_valid, bool);
        result(r.timestamp, u64);
      } else if (kind === "rawPpg") {
        const size = result(r.data_size, u64);
        for (const key of ["infrared_data", "red_data", "blue_data", "green_data"]) arrayResult(r[key], BigUint64Array, size);
        result(r.timestamp, u64);
      } else {
        const channels = rows(r.channels, "channel_index", u32), num = result(r.number_of_channels, u64);
        if (num === void 0 && channels.length) return fail2("format");
        count(num, channels.length);
        const size = result(r.channel_data_size, u64);
        for (const c of channels) arrayResult(c.channel_data, BigInt64Array, size);
        arrayResult(r.timestamps, BigUint64Array, result(r.number_of_timestamps, u64));
      }
    }
  } else if (kind === "hrv") result(d.hrv, (v) => checkedTeslasuitValue("TsHrv", v));
  else if (kind === "bia") {
    const channels = rows(d.channels, "channel_index", u32);
    enumeration(result(d.number_of_channels, u64), result(d.channels_indexes, ids32), channels, "channel_index");
    for (const c of channels) {
      const values = rows(c.measurements, "frequency_value", u32, false);
      enumeration(result(c.number_of_frequencies, u64), result(c.frequencies, typed(Uint32Array)), values, "frequency_value");
      for (const v of values) result(v.complex_value, (x) => checkedTeslasuitValue("TsComplex", x));
    }
  } else if (kind === "currentFeedback") {
    const nodes = rows(d.nodes, "node_index", u8);
    enumeration(result(d.number_of_nodes, u64), result(d.nodes_indexes, ids8), nodes, "node_index");
    for (const n of nodes) {
      const channels = rows(n.channels, "channel_index", u32);
      enumeration(result(n.number_of_channels, u64), result(n.channels_indexes, ids32), channels, "channel_index");
      for (const c of channels) result(c.channel_value, u32);
    }
  } else if (kind === "forcePositions") for (const r of rows(d.joints, "index", i32)) {
    result(r.flexion_angle, f32);
    result(r.abduction_angle, f32);
  }
  else fail2("format");
}

// src/integrations/teslasuit/device.ts
var owners = /* @__PURE__ */ new WeakMap();
var bound = (v, fallback, max) => {
  const n = v === void 0 ? fallback : v;
  if (!Number.isSafeInteger(n) || n < 1 || n > max) return fail2("input");
  return n;
};
var Session = class {
  constructor(config, onFailure) {
    this.config = config;
    this.onFailure = onFailure;
  }
  config;
  onFailure;
  native;
  descriptor;
  closed = false;
  validated = 0;
  lastSequence = 0;
  lastReceivedMonotonicNs;
  lastDeviceEvent;
  lastFailure;
  lastCloseResult;
  earlySession;
  nativeClose;
  closing;
  nativeClosing;
  lifetime = new AbortController();
  detach = () => {
  };
  receipt(input) {
    const r = small(input), known = this.descriptor?.sessionId ?? this.earlySession;
    if (!r || r.sourceId !== this.config.request.sourceId || !text(r.sessionId) || known && r.sessionId !== known || !(r.handleId === null || text(r.handleId)) || this.descriptor && r.handleId !== this.descriptor.handleId || typeof r.forced !== "boolean") return fail2("format");
    sameDevice(r.device, this.config.request.selection.device);
    for (const key of ["callbacksDrained", "deviceEventCallbackReleased", "deviceHandleClosed", "sdkReleased"]) if (typeof r[key] !== "boolean" || !r.forced && !r[key]) return fail2("format");
    const expected = subsystemModes(this.config.request.streams), seen = /* @__PURE__ */ new Set();
    if (!Array.isArray(r.streams) || r.streams.length !== expected.size) return fail2("format");
    for (const release of r.streams) {
      const s = object(release), mode = expected.get(s.subsystem);
      if (!mode || seen.has(s.subsystem) || s.mode !== mode || typeof s.callbacksDrained !== "boolean" || (mode === "attached" ? s.ownedStreamingStopped !== null : typeof s.ownedStreamingStopped !== "boolean") || !r.forced && (!s.callbacksDrained || mode === "owned" && !s.ownedStreamingStopped)) return fail2("format");
      seen.add(s.subsystem);
    }
    return r;
  }
  report(native) {
    this.lastCloseResult = Object.freeze({ status: "reported", forced: native.forced, native });
    if (!native.forced && owners.get(this.config.host) === this) owners.delete(this.config.host);
  }
  cleanup() {
    if (this.nativeClosing) return this.nativeClosing;
    if (!this.native || !this.nativeClose) {
      this.lastCloseResult ??= Object.freeze({ status: "unconfirmed", forced: true, code: "source" });
      return Promise.resolve();
    }
    this.nativeClosing = Promise.resolve().then(async () => {
      try {
        this.report(this.receipt(await this.nativeClose.call(this.native)));
      } catch (error) {
        this.lastCloseResult = Object.freeze({ status: "unconfirmed", forced: true, code: error instanceof TeslasuitDeviceError || error instanceof TeslasuitRecordError ? "format" : "source" });
      }
    });
    return this.nativeClosing;
  }
  close() {
    if (this.closing) {
      void this.cleanup();
      return this.closing;
    }
    this.closed = true;
    this.detach();
    this.closing = Promise.resolve().then(async () => {
      let timer;
      try {
        await Promise.race([this.cleanup(), new Promise((resolve) => {
          timer = setTimeout(() => {
            this.lastCloseResult = Object.freeze({ status: "unconfirmed", forced: true, code: "deadline" });
            resolve();
          }, this.config.closeTimeoutMs);
        })]);
      } finally {
        clearTimeout(timer);
      }
    });
    this.lifetime.abort();
    return this.closing;
  }
  fault(code) {
    if (this.closed) return;
    this.lastFailure = code;
    void this.close();
    this.onFailure(new LocalDeviceError(code === "capacity" ? "capacity" : code === "aborted" ? "aborted" : code === "source" ? "source-error" : "invalid-output"));
  }
  async open(push, signal, startSignal) {
    if (signal.aborted || startSignal?.aborted) return fail2("aborted");
    if (owners.has(this.config.host)) return fail2("busy");
    owners.set(this.config.host, this);
    const abort = () => this.fault("aborted"), lifetimeAbort = () => {
      if (!this.descriptor) this.lastFailure ??= "aborted";
      void this.close();
    };
    signal.addEventListener("abort", lifetimeAbort, { once: true });
    startSignal?.addEventListener("abort", abort, { once: true });
    this.detach = () => {
      signal.removeEventListener("abort", lifetimeAbort);
      startSignal?.removeEventListener("abort", abort);
    };
    try {
      const request = small(this.config.request);
      const native = await this.config.open.call(this.config.host, request, {
        push: async (input) => {
          if (this.closed || this.lifetime.signal.aborted) return fail2("closed");
          try {
            const { value, bytes } = snapshotNativeRecord3(input, this.config.decode, fail2), r = value;
            if (!r || r.sourceId !== this.config.request.sourceId || !text(r.sessionId) || this.descriptor && r.sessionId !== this.descriptor.sessionId || this.earlySession && r.sessionId !== this.earlySession) return fail2("identity");
            sameDevice(r.device, this.config.request.selection.device);
            if (!Number.isSafeInteger(r.sequence) || r.sequence <= this.lastSequence || typeof r.receivedMonotonicNs !== "bigint" || r.receivedMonotonicNs < 0n || r.receivedMonotonicNs > 18446744073709551615n || this.lastReceivedMonotonicNs !== void 0 && r.receivedMonotonicNs < this.lastReceivedMonotonicNs) return fail2("identity");
            if (r.kind === "deviceEvent") {
              const data = object(r.data);
              if (!Number.isInteger(data.event) || data.event < -2147483648 || data.event > 2147483647) return fail2("format");
              this.lastDeviceEvent = r;
            } else {
              if (!Object.hasOwn(this.config.request.streams, r.kind)) return fail2("identity");
              streamData(r.kind, r.data);
            }
            this.earlySession ??= r.sessionId;
            this.lastSequence = r.sequence;
            this.lastReceivedMonotonicNs = r.receivedMonotonicNs;
            this.validated++;
            if (r.kind === "deviceEvent" && r.data.event !== 1) return fail2("source");
            await push(r, bytes);
          } catch (error) {
            const code = error instanceof TeslasuitDeviceError ? error.code : error instanceof TeslasuitRecordError ? error.code === "capacity" ? "capacity" : "format" : error instanceof LocalDeviceError ? error.code === "capacity" ? "capacity" : "closed" : "format";
            if (code === "capacity" && (this.lastFailure === void 0 || this.lastFailure === "aborted")) this.lastFailure = "capacity";
            this.fault(code);
            throw new TeslasuitDeviceError(code);
          }
        },
        fail: () => this.fault("source")
      }, this.lifetime.signal);
      this.native = native;
      this.nativeClose = method(native, "close");
      if (!native || !this.nativeClose) return fail2("format");
      const property = Object.getOwnPropertyDescriptor(native, "descriptor");
      if (!property || !("value" in property)) return fail2("format");
      const d = small(property.value), s = this.config.request.selection;
      if (!d || d.sourceId !== this.config.request.sourceId || !text(d.sessionId) || this.earlySession && d.sessionId !== this.earlySession || !text(d.handleId) || d.attached !== true || d.productType !== s.productType || d.deviceSide !== s.deviceSide || !(d.name === null || typeof d.name === "string") || !(d.serial === null || typeof d.serial === "string") || s.serial !== void 0 && s.serial !== d.serial) return fail2("identity");
      sameDevice(d.device, s.device);
      sameVersion(d.sdkVersion, this.config.request.expectedSdkVersion);
      sameStreams(d.streams, this.config.request.streams);
      this.descriptor = d;
      const closed = native.closed;
      if (typeof closed !== "boolean") return fail2("format");
      if (this.closed || signal.aborted || startSignal?.aborted || closed) {
        await this.cleanup();
        return fail2("closed");
      }
      return this;
    } catch (error) {
      this.lastFailure ??= error instanceof TeslasuitDeviceError ? error.code : error instanceof TeslasuitRecordError ? "format" : "source";
      if (!this.native && error && typeof error === "object") {
        const d = Object.getOwnPropertyDescriptor(error, "closeResult");
        if (d && "value" in d) try {
          this.report(this.receipt(d.value));
        } catch {
        }
      }
      await this.close();
      throw new TeslasuitDeviceError(this.lastFailure);
    } finally {
      startSignal?.removeEventListener("abort", abort);
      if (this.closed) this.detach();
    }
  }
};
var metricKinds = { events: [], activity: ["mocapSensors", "mocapSkeleton", "forcePositions"], accelerometer: ["mocapSensors"], gyroscope: ["mocapSensors"], magnetometer: ["mocapSensors"], ppg: ["ppg", "rawPpg"], heartRate: ["ppg"], hrv: ["hrv"], emg: ["emg"], bodyComposition: ["bia"] };
function teslasuitDevice(options) {
  const o = fields(options, ["host", "sourceId", "selection", "expectedSdkVersion", "streams", "decode", "maxBufferedReadings", "maxBufferedBytes", "closeTimeoutMs"]);
  const api = o.host && typeof o.host === "object" ? Object.getOwnPropertyDescriptor(o.host, "api") : void 0, open = method(o.host, "open");
  if (!o.host || typeof o.host !== "object" || !api || !("value" in api) || !api.value || typeof api.value !== "object" || !open || !text(o.sourceId)) return fail2("input");
  const version = checkedTeslasuitValue("TsVersion", small(o.expectedSdkVersion)), selected = streams(small(o.streams));
  const request = Object.freeze({ sourceId: o.sourceId, selection: selection(o.selection), expectedSdkVersion: version, streams: selected }), decode = Object.freeze({ ...fields(o.decode === void 0 ? {} : o.decode, ["maxBytes", "maxValues", "maxDepth", "maxArrayLength"]) });
  const config = { host: o.host, open, request, decode: teslasuitDecodeLimits(decode), closeTimeoutMs: bound(o.closeTimeoutMs, 5e3, 3e4) };
  const routes = { events: { select: (r) => r } };
  for (const [metric, kinds] of Object.entries(metricKinds)) if (metric !== "events" && kinds.some((k) => Object.hasOwn(selected, k))) routes[metric] = { select: (r) => kinds.includes(r.kind) ? r : void 0 };
  const sizes = /* @__PURE__ */ new WeakMap();
  let last;
  const bridge = callbackDevice({ id: "teslasuit", transport: "native-sdk-host", routes, retainedBytes: (r) => sizes.get(r) ?? 0, maxBufferedReadings: bound(o.maxBufferedReadings, 4, 64), maxBufferedBytes: bound(o.maxBufferedBytes, 1048576, 67108864), connect: async (input, callbacks, signal) => {
    const start = fields(input ?? {}, ["signal"]);
    assertHapticsSignal(start.signal, () => new TeslasuitDeviceError("input"));
    const owner = owners.get(config.host);
    if (owner) return fail2(owner.lastCloseResult?.forced ? "ownership" : "busy");
    const s = last = new Session(config, callbacks.fail);
    return s.open((event, bytes) => {
      sizes.set(event, bytes);
      return callbacks.push(event);
    }, signal, start.signal);
  } });
  const readers = {}, streamReaders = {};
  const query = (input) => {
    const r = fields(input ?? {}, ["signal"]);
    assertHapticsSignal(r.signal, () => new TeslasuitDeviceError("input"));
  };
  for (const metric of Object.keys(routes)) {
    const getter = "get" + metric[0].toUpperCase() + metric.slice(1), read = bridge[getter];
    readers[getter] = (input, context) => {
      query(input);
      return Reflect.apply(read, bridge, [input, context]);
    };
    streamReaders[metric] = (input, context) => {
      query(input);
      return Reflect.apply(bridge.streams[metric], bridge.streams, [input, context]);
    };
  }
  return Object.freeze({ ...bridge, ...readers, streams: Object.freeze(streamReaders), getProfile(input, context) {
    fields(input ?? {}, []);
    const s = bridge.api.connection();
    if (context.signal.aborted) return fail2("aborted");
    if (context.session !== s) return fail2("closed");
    return healthReading(s.descriptor, s.descriptor);
  }, commands: Object.freeze({ status(input, context) {
    fields(input ?? {}, []);
    if (context.signal.aborted) return fail2("aborted");
    const s = last;
    if (!s || context.session !== s || !s.descriptor) return fail2("closed");
    return Object.freeze({ descriptor: s.descriptor, closed: s.closed, lastDeviceEvent: s.lastDeviceEvent ?? null, lastFailure: s.lastFailure ?? null, cleanup: s.lastCloseResult ?? null, validated: s.validated, lastSequence: s.lastSequence, lastReceivedMonotonicNs: s.lastReceivedMonotonicNs ?? null });
  } }), reservedCommands: Object.freeze(["status"]), api: Object.freeze({ native: api.value, connection: () => bridge.api.connection().native, stats: () => Object.freeze({ ...bridge.api.bufferStats(), validated: last?.validated ?? 0, lastSequence: last?.lastSequence ?? 0, lastReceivedMonotonicNs: last?.lastReceivedMonotonicNs }), get lastCloseResult() {
    return last?.lastCloseResult;
  }, get lastFailure() {
    return last?.lastFailure;
  }, get lastDeviceEvent() {
    return last?.lastDeviceEvent;
  } }) });
}
export {
  TeslasuitDeviceError,
  TeslasuitRecordError,
  classifyTeslasuitStatus,
  decodeTeslasuitRecord,
  teslasuitDevice,
  teslasuitDocumentationSnapshot,
  teslasuitEnums,
  teslasuitRecordSchema
};
