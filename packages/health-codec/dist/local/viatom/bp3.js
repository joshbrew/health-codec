// src/local/viatom/bp3.ts
import { ViatomError as ViatomError20 } from "../viatom-types.js";

// src/integrations/viatom/native-word-file.ts
import { ViatomError } from "../viatom-types.js";
var utf8 = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
function viatomNativeWordWidth(b) {
  if (b.length < 138) throw new ViatomError("format");
  if (b[0] !== 3) return 2;
  const mask = new DataView(b.buffer, b.byteOffset, b.byteLength).getUint32(
    35,
    true
  );
  return mask === 4294967295 ? 4 : mask === 16777215 ? 3 : mask === 65535 ? 2 : 1;
}
function decodeViatomNativeWordConfig(b) {
  const wordBytes = viatomNativeWordWidth(b), d = new DataView(b.buffer, b.byteOffset, b.byteLength), wide = b[0] === 3, serialBytes = b.subarray(wide ? 48 : 42, wide ? 80 : 74);
  let end = serialBytes.length, serial;
  while (end && serialBytes[end - 1] === 0) end--;
  try {
    serial = utf8.decode(serialBytes.subarray(0, end));
  } catch {
    serial = null;
  }
  return {
    configSizeRaw: d.getUint16(10, true),
    sampleRateRaw: d.getUint16(16, true),
    sampleSizeRaw: d.getUint32(18, true),
    leadSizeRaw: b[22],
    leadConfig: [b[23], b[24], b[25], b[26]],
    waveConfig: [
      d.getUint16(27, true),
      d.getUint16(29, true),
      d.getUint16(31, true),
      d.getUint16(33, true)
    ],
    accuracyRaw: wide ? d.getUint32(35, true) : d.getUint16(35, true),
    maxValueRaw: wide ? d.getUint32(39, true) : d.getUint16(37, true),
    baselineRaw: wide ? d.getUint32(43, true) : d.getUint16(39, true),
    deviceTypeRaw: b[wide ? 47 : 41],
    serial,
    layout: wide ? "sdk139-wide-v3" : "sdk139-u16",
    wordBytes,
    sampleOrganization: "flat-native-words"
  };
}
function readViatomNativeWords(raw, wordBytes, startWord) {
  if (raw.length % wordBytes) throw new ViatomError("format");
  const values = new Uint32Array(raw.length / wordBytes);
  for (let i = 0; i < values.length; i++) {
    let n = 0;
    for (let j = 0; j < wordBytes; j++)
      n += raw[i * wordBytes + j] * 2 ** (j * 8);
    values[i] = n;
  }
  return {
    values,
    sdkSignedValues: wordBytes === 4 ? new Int32Array(values.buffer) : null,
    raw,
    unit: "native-count",
    startWord,
    clockBasis: "flat-word-index",
    validity: "not-specified"
  };
}

// src/integrations/viatom/bp3/codec.ts
import { ViatomError as ViatomError8 } from "../viatom-types.js";

// src/integrations/viatom/info38.ts
import { ViatomError as ViatomError2 } from "../viatom-types.js";
function readViatomInfo38(raw, serialPolicy = "ascii") {
  if (raw.length < 38) throw new ViatomError2("format");
  const sn = serialPolicy === "ascii" ? raw[37] : Math.min(raw[37], 18);
  if (sn > 18 || 38 + sn > raw.length) throw new ViatomError2("format");
  const serialBytes = raw.slice(38, 38 + sn);
  if (serialPolicy === "ascii" && serialBytes.some((b) => b < 32 || b > 126))
    throw new ViatomError2("format");
  const word2 = (bytes, at) => bytes[at] | bytes[at + 1] << 8;
  return {
    hardware: raw[0],
    firmware: [raw[4], raw[3], raw[2], raw[1]],
    bootloader: [raw[8], raw[7], raw[6], raw[5]],
    branchBytes: raw.slice(9, 17),
    fileVersion: raw[17],
    projectId: word2(raw, 18),
    deviceType: word2(raw, 20),
    protocolBytes: [raw[22], raw[23]],
    calendar: {
      year: word2(raw, 24),
      month: raw[26],
      day: raw[27],
      hour: raw[28],
      minute: raw[29],
      second: raw[30]
    },
    maxPacketLength: word2(raw, 31),
    serial: new TextDecoder().decode(serialBytes),
    serialBytes,
    raw
  };
}

// src/integrations/viatom/codec.ts
import {
  ViatomError as ViatomError3
} from "../viatom-types.js";
var viatomBound = (n, min, max) => {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new ViatomError3("input");
  return n;
};
function viatomBytes(input, min = 0, max = 65535) {
  if (!(input instanceof Uint8Array) || typeof SharedArrayBuffer !== "undefined" && input.buffer instanceof SharedArrayBuffer)
    throw new ViatomError3("input");
  if (input.length < min || input.length > max)
    throw new ViatomError3("capacity");
  return new Uint8Array(input);
}
function viatomCrc8(bytes) {
  let crc = 0;
  for (const b of bytes) {
    crc ^= b;
    for (let i = 0; i < 8; i++)
      crc = crc & 128 ? (crc << 1 ^ 7) & 255 : crc << 1 & 255;
  }
  return crc;
}
function encodeViatomRequest(family, command, sequence = 0, payload = new Uint8Array(0)) {
  if (![
    "oxy",
    "oxy2",
    "er1",
    "er2",
    "er3",
    "ecn",
    "lepod",
    "bp2",
    "bp2w",
    "lpbp2w",
    "bp3",
    "pf10aw1",
    "oxy-s3",
    "oxy-s2",
    "oxy-si"
  ].includes(family))
    throw new ViatomError3("input");
  viatomBound(command, 0, 255);
  viatomBound(sequence, 0, family === "oxy" ? 65535 : 255);
  const body = viatomBytes(payload), out = new Uint8Array(body.length + 8);
  out.set([family === "oxy" ? 170 : 165, command, command ^ 255]);
  if (family === "oxy") {
    out[3] = sequence & 255;
    out[4] = sequence >> 8;
  } else {
    out[3] = 0;
    out[4] = sequence;
  }
  out[5] = body.length & 255;
  out[6] = body.length >> 8;
  out.set(body, 7);
  out[out.length - 1] = viatomCrc8(out.subarray(0, -1));
  return out;
}
function createViatomDecoder(family, maxPayloadBytes = 8192) {
  if (![
    "oxy",
    "oxy2",
    "er1",
    "er2",
    "er3",
    "ecn",
    "lepod",
    "bp2",
    "bp2w",
    "lpbp2w",
    "bp3",
    "pf10aw1",
    "oxy-s3",
    "oxy-s2",
    "oxy-si"
  ].includes(family))
    throw new ViatomError3("input");
  const limit = viatomBound(maxPayloadBytes, 1, 65535), buffer = new Uint8Array(limit + 8);
  let used = 0, expected = 7, failed = false;
  return {
    /** Nonzero means a partial native frame remains;never discard it to assume a no-reply handshake succeeded. */
    get bufferedBytes() {
      return used;
    },
    reset() {
      buffer.fill(0);
      used = 0;
      expected = 7;
      failed = false;
    },
    push(input) {
      if (failed) throw new ViatomError3("closed");
      const bytes = viatomBytes(input, 1, 65536), frames = [];
      let p = 0, sensitiveInput = false;
      try {
        while (p < bytes.length) {
          const n = Math.min(expected - used, bytes.length - p);
          buffer.set(bytes.subarray(p, p + n), used);
          used += n;
          p += n;
          if (family !== "oxy" && used >= 2 && buffer[1] === 255)
            sensitiveInput = true;
          if (used < expected) continue;
          if (expected === 7) {
            if (buffer[0] !== (family === "oxy" ? 85 : 165) || (buffer[1] ^ buffer[2]) !== 255)
              throw new ViatomError3("format");
            const length = buffer[5] | buffer[6] << 8;
            if (length > limit) throw new ViatomError3("capacity");
            expected = length + 8;
            continue;
          }
          const raw = buffer.slice(0, used);
          if (viatomCrc8(raw.subarray(0, -1)) !== raw[raw.length - 1]) {
            if (family !== "oxy" && raw[1] === 255) raw.fill(0);
            throw new ViatomError3("format");
          }
          frames.push({
            family,
            sequence: family === "oxy" ? raw[3] | raw[4] << 8 : raw[4],
            status: family === "oxy" ? raw[1] : raw[3],
            command: family === "oxy" ? void 0 : raw[1],
            payload: raw.slice(7, -1),
            raw
          });
          if (frames.length > 64) throw new ViatomError3("capacity");
          if (family !== "oxy" && raw[1] === 255) buffer.fill(0, 0, used);
          used = 0;
          expected = 7;
        }
        return frames;
      } catch (e) {
        failed = true;
        for (const frame of frames)
          if (frame.command === 255) {
            frame.raw.fill(0);
            frame.payload.fill(0);
          }
        throw e;
      } finally {
        if (sensitiveInput) {
          bytes.fill(0);
          if (failed) buffer.fill(0);
        }
      }
    }
  };
}
var word = (b, o) => b[o] | b[o + 1] << 8;
function decodeViatomInfo(family, input) {
  const raw = viatomBytes(input, 1, 8192);
  if (family === "oxy") {
    let text2;
    try {
      text2 = new TextDecoder("utf-8", { fatal: true }).decode(raw);
    } catch {
      throw new ViatomError3("format");
    }
    const a = text2.indexOf("{"), z = text2.lastIndexOf("}");
    if (a < 0 || z < a || !/^[\s\x00]*$/.test(text2.slice(0, a) + text2.slice(z + 1)))
      throw new ViatomError3("format");
    let json;
    try {
      json = JSON.parse(text2.slice(a, z + 1));
    } catch {
      throw new ViatomError3("format");
    }
    if (!json || typeof json !== "object" || Array.isArray(json))
      throw new ViatomError3("format");
    const known = {};
    for (const k of [
      "SN",
      "SoftwareVer",
      "HardwareVer",
      "BootloaderVer",
      "FileVer",
      "Model",
      "Region",
      "SPCPVer",
      "CurMode",
      "CurState",
      "BranchCode",
      "CurTIME",
      "CurBAT",
      "CurBatState",
      "FileList",
      "CurOxiThr",
      "OxiSwitch",
      "HRSwitch",
      "HRLowThr",
      "HRHighThr",
      "CurMotor",
      "LightingMode",
      "LightStr"
    ])
      if (Object.hasOwn(json, k)) {
        const v = json[k];
        if (typeof v !== "string" && typeof v !== "number")
          throw new ViatomError3("format");
        known[k] = v;
      }
    return { family, ...known, json, raw };
  }
  if (family !== "oxy2") throw new ViatomError3("format");
  return { family, ...readViatomInfo38(raw) };
}
function decodeViatomBattery(input) {
  const raw = viatomBytes(input, 4, 8192);
  return { state: raw[0], percent: raw[1], millivolts: word(raw, 2), raw };
}

// src/integrations/viatom/bp2/codec.ts
import { ViatomError as ViatomError4 } from "../viatom-types.js";
var signedByte = (n) => n >= 128 ? n - 256 : n;
function bp2DecodePolicy(o) {
  if (!o || o.profile !== "bp2-sdk139-rt") throw new ViatomError4("input");
  const calibration = o.calibration ?? "native-counts";
  if (calibration !== "native-counts" && calibration !== "sdk-0.003098") throw new ViatomError4("input");
  return { calibration, max: viatomBound(o.maxWaveSamples ?? 4096, 0, 32751) };
}
var states = {
  0: "sleep",
  1: "history",
  2: "charging",
  3: "ready",
  4: "bp-measuring",
  5: "bp-end",
  6: "ecg-measuring",
  7: "ecg-end",
  15: "bp-average-measuring",
  16: "bp-average-wait",
  17: "bp-average-end",
  20: "ven"
};
function status(raw) {
  const d = new DataView(raw.buffer, raw.byteOffset, raw.byteLength), battery = raw.slice(1, 5);
  return {
    deviceStatusRaw: raw[0],
    sdkDeviceStatus: signedByte(raw[0]),
    state: states[raw[0]] ?? null,
    battery: {
      statusRaw: raw[1],
      state: ["normal", "charging", "charged", "low"][raw[1]] ?? null,
      percentRaw: raw[2],
      millivoltsRaw: d.getUint16(3, true),
      volts: d.getUint16(3, true) / 1e3,
      raw: battery
    },
    averageCount: raw[5],
    averageWaitTick: raw[6],
    flagRaw: raw[7],
    sdkFlag: raw[7] === 1,
    reserved: raw[8],
    raw
  };
}
function decodeViatomBp2Status(input, options) {
  bp2DecodePolicy(options);
  if (!(input instanceof Uint8Array)) throw new ViatomError4("input");
  if (input.length !== 9) throw new ViatomError4("format");
  return status(viatomBytes(input, 9, 9));
}
function parameter(type, raw) {
  const d = new DataView(raw.buffer, raw.byteOffset, raw.byteLength), u16 = (at) => d.getUint16(at, true);
  if (type === 0) return {
    kind: "bp-measuring",
    type,
    pressureRaw: u16(1),
    sdkPressure: Math.trunc(u16(1) / 100),
    pressureUnit: "native",
    pulseCode: raw[3],
    pulse: raw[3] === 1,
    pulseRate: u16(4),
    deflateCode: raw[6],
    deflate: raw[6] === 1,
    byte0: raw[0],
    raw
  };
  if (type === 1) return {
    kind: "bp-result",
    type,
    deflateCode: raw[0],
    deflate: raw[0] === 1,
    pressureRaw: u16(1),
    sdkPressure: u16(1),
    pressureUnit: "native",
    systolicRaw: u16(3),
    diastolicRaw: u16(5),
    meanRaw: u16(7),
    pulseRate: u16(9),
    resultCodeRaw: raw[11],
    sdkResultCode: signedByte(raw[11]),
    raw
  };
  if (type === 2) {
    const flags = d.getUint32(4, true);
    return {
      kind: "ecg-measuring",
      type,
      durationRaw: d.getUint32(0, true),
      sdkDuration: d.getInt32(0, true),
      flagsRaw: flags,
      unknownFlags: (flags & 4294967292) >>> 0,
      poorSignal: !!(flags & 1),
      leadOff: !!(flags & 2),
      heartRate: u16(8),
      raw
    };
  }
  if (type === 3) return {
    kind: "ecg-result",
    type,
    resultRaw: d.getUint32(0, true),
    sdkResultCode: d.getInt32(0, true),
    heartRate: u16(4),
    qrsRaw: u16(6),
    pvcsRaw: u16(8),
    qtcRaw: u16(10),
    raw
  };
  return { kind: "opaque", type, raw };
}
function decodeViatomBp2Live(input, options) {
  const o = bp2DecodePolicy(options);
  if (!(input instanceof Uint8Array)) throw new ViatomError4("input");
  if (input.length < 32 || input.length > 65535 || (input.length - 32) % 2) throw new ViatomError4("format");
  const count = (input.length - 32) / 2;
  if (count > o.max) throw new ViatomError4("capacity");
  const raw = viatomBytes(input), type = raw[9], ecg = type === 2 || type === 3, waveRaw = raw.slice(32), d = new DataView(waveRaw.buffer), values = new Int16Array(count), sdkZeroMarker = new Uint8Array(count), millivolts = ecg && o.calibration === "sdk-0.003098" ? new Float64Array(count) : null;
  for (let i = 0; i < count; i++) {
    const n = d.getInt16(i * 2, true);
    values[i] = n;
    sdkZeroMarker[i] = n === 32767 ? 1 : 0;
    if (millivolts) millivolts[i] = n * 3098e-6;
  }
  return {
    profile: options.profile,
    status: status(raw.slice(0, 9)),
    parameter: parameter(type, raw.slice(10, 30)),
    wave: {
      values,
      sdkZeroMarker,
      unit: "native-count",
      documentedSampleRateHz: ecg ? 250 : null,
      calibration: o.calibration,
      millivolts,
      declaredSizeRaw: raw[30] | raw[31] << 8,
      sampleCount: count,
      raw: waveRaw
    },
    raw,
    clockBasis: "not-provided"
  };
}
function decodeViatomBp2Info(input) {
  const parsed = decodeViatomInfo("oxy2", input);
  if (parsed.family !== "oxy2") throw new ViatomError4("format");
  const { family: _family, fileVersion: _file, projectId: _project, ...data } = parsed;
  return { ...data, family: "bp2", headerProfile: "bp2-sdk139-info38", reserved17To19: data.raw.slice(17, 20) };
}

// src/integrations/viatom/lpbp2w/codec.ts
import { ViatomError as ViatomError7 } from "../viatom-types.js";

// src/integrations/viatom/bp2/recording.ts
import { ViatomError as ViatomError5 } from "../viatom-types.js";
function bp2Diagnosis(n) {
  const special = n >= 4294967294, flag = (mask) => !special && !!(n & mask);
  return { raw: n, sdkSignedCode: n | 0, status: n === 0 ? "regular" : n === 4294967295 ? "poor-signal" : n === 4294967294 ? "lead-off" : "flags", fastHeartRate: flag(1), slowHeartRate: flag(2), irregular: flag(4), pvcs: flag(8), heartPause: flag(16), fibrillation: flag(32), wideQrs: flag(64), prolongedQtc: flag(128), shortQtc: flag(256), unknownBits: special ? 0 : (n & 4294966784) >>> 0 };
}

// src/integrations/viatom/checkme/calendar.ts
var monthDays = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
function validCheckmeCalendar(value) {
  if (!value || !Number.isInteger(value.year) || value.year < 1 || value.year > 9999 || !Number.isInteger(value.month) || value.month < 1 || value.month > 12 || !Number.isInteger(value.day) || value.day < 1 || !Number.isInteger(value.hour) || value.hour < 0 || value.hour > 23 || !Number.isInteger(value.minute) || value.minute < 0 || value.minute > 59 || !Number.isInteger(value.second) || value.second < 0 || value.second > 59) return false;
  const leap = value.year % 4 === 0 && (value.year % 100 !== 0 || value.year % 400 === 0);
  return value.day <= (value.month === 2 && leap ? 29 : monthDays[value.month - 1]);
}

// src/integrations/viatom/cuff-records.ts
var utf82 = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
var view = (raw) => new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
function identity(raw, at = 0) {
  const d = view(raw);
  return {
    raw,
    timeRawSeconds: d.getUint32(at, true),
    sdkSignedTimeSeconds: d.getInt32(at, true),
    uid: d.getUint32(at + 4, true),
    clockBasis: "native-seconds-unresolved",
    uploadCodeRaw: raw[at + 9],
    uploaded: raw[at + 9] === 1
  };
}
function decodeViatomCuffEcgRow(raw, at = 0) {
  const d = view(raw), resultRaw = d.getUint32(at + 14, true);
  return {
    ...identity(raw, at),
    kind: "ecg",
    codeRaw: raw[at + 8],
    recordingSecondsRaw: d.getUint32(at + 10, true),
    sdkRecordingSeconds: d.getInt32(at + 10, true),
    resultRaw,
    diagnosis: bp2Diagnosis(resultRaw),
    heartRate: d.getUint16(at + 18, true),
    qrsRaw: d.getUint16(at + 20, true),
    pvcsRaw: d.getUint16(at + 22, true),
    qtcRaw: d.getUint16(at + 24, true)
  };
}
function decodeViatomCuffUser(raw) {
  const d = view(raw), birthdayRaw = d.getUint32(74, true), year = Math.floor(birthdayRaw / 1e4), month = Math.floor(birthdayRaw / 100) % 100, day = birthdayRaw % 100;
  const name = (at) => {
    let end = at + 32;
    while (end > at && raw[end - 1] === 0) end--;
    try {
      return utf82.decode(raw.subarray(at, end));
    } catch {
      return null;
    }
  };
  return {
    raw,
    recordBytes: raw.length,
    aid: d.getUint32(2, true),
    uid: d.getUint32(6, true),
    firstName: name(10),
    lastName: name(42),
    birthdayRaw,
    birthday: birthdayRaw >= 1e7 && validCheckmeCalendar({
      year,
      month,
      day,
      hour: 0,
      minute: 0,
      second: 0
    }) ? `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}` : null,
    heightRaw: d.getUint16(78, true),
    weightRaw: d.getUint16(80, true),
    heightSdkScaled: d.getUint16(78, true) / 10,
    weightSdkScaled: d.getUint16(80, true) / 10,
    genderRaw: raw[82],
    iconRaw: raw.slice(94)
  };
}
function decodeViatomCuffBpRow(r) {
  const d = view(r);
  return {
    ...identity(r),
    kind: "blood-pressure",
    measureModeRaw: r[8],
    intervalRaw: d.getUint16(10, true),
    statusCodeRaw: r[12],
    systolicRaw: d.getUint16(13, true),
    diastolicRaw: d.getUint16(15, true),
    meanRaw: d.getUint16(17, true),
    pulseRate: r[19],
    resultFlagsRaw: r[20],
    irregular: !!(r[20] & 1),
    movement: !!(r[20] & 2),
    code21Raw: r[21],
    pressureUnit: "native"
  };
}

// src/integrations/viatom/bp2w/codec.ts
import { ViatomError as ViatomError6 } from "../viatom-types.js";
function decodeViatomBp2wConfig(bytes) {
  if (!(bytes instanceof Uint8Array) || bytes.length < 36)
    throw new ViatomError6("format");
  const raw = viatomBytes(bytes, 36), averageModeRaw = raw[25], averageMode = averageModeRaw === 0 ? "single" : averageModeRaw <= 4 ? "average-3" : null;
  return {
    raw,
    soundFlagsRaw: raw[24],
    soundOn: !!(raw[24] & 1),
    averageModeRaw,
    averageMode,
    averageIntervalSeconds: [null, 30, 60, 90, 120][averageModeRaw] ?? null
  };
}

// src/integrations/viatom/lpbp2w/codec.ts
function decodeViatomLpBp2wConfig(bytes) {
  const c = decodeViatomBp2wConfig(bytes), n = c.raw[26];
  return { ...c, volumeRaw: n, volume: n <= 3 ? n : null };
}

// src/integrations/viatom/bp3/codec.ts
var view2 = (b) => new DataView(b.buffer, b.byteOffset, b.byteLength);
var utf83 = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
function text(b) {
  let end = b.length;
  while (end && b[end - 1] === 0) end--;
  try {
    return utf83.decode(b.subarray(0, end));
  } catch {
    return null;
  }
}
function bp3Policy(o) {
  if (!o || o.profile !== "bp3-sdk139-rt") throw new ViatomError8("input");
  return bp2DecodePolicy({ ...o, profile: "bp2-sdk139-rt" });
}
function decodeViatomBp3Info(bytes) {
  return {
    ...decodeViatomBp2Info(bytes),
    family: "bp3",
    headerProfile: "bp3-sdk139-info38"
  };
}
function decodeViatomBp3Status(bytes, o) {
  bp3Policy(o);
  return decodeViatomBp2Status(bytes, { ...o, profile: "bp2-sdk139-rt" });
}
var decodeViatomBp3Config = decodeViatomLpBp2wConfig;
function decodeViatomBp3Live(bytes, o) {
  const p = bp3Policy(o), base = decodeViatomBp2Live(bytes, { ...o, profile: "bp2-sdk139-rt" }), raw = base.parameter.raw, d = view2(raw), type = base.parameter.type, ecg = [2, 3, 4].includes(type);
  const parameter2 = type !== 4 ? base.parameter : {
    kind: "bp-ecg-measuring",
    type: 4,
    raw,
    deflateCode: raw[0],
    deflate: raw[0] === 1,
    pressureRaw: d.getUint16(1, true),
    sdkPressure: d.getInt16(1, true) / 100 | 0,
    pressureUnit: "native",
    pulseCode: raw[3],
    pulse: raw[3] === 1,
    pulseRate: d.getUint16(4, true),
    durationRaw: d.getUint32(6, true),
    sdkDuration: d.getInt32(6, true),
    flagsRaw: d.getUint32(10, true),
    unknownFlags: (d.getUint32(10, true) & 4294967292) >>> 0,
    poorSignal: !!(raw[10] & 1),
    leadOff: !!(raw[10] & 2),
    heartRate: d.getUint16(14, true)
  };
  return {
    ...base,
    profile: o.profile,
    parameter: parameter2,
    wave: {
      ...base.wave,
      documentedSampleRateHz: ecg ? 125 : null,
      millivolts: type === 4 && p.calibration === "sdk-0.003098" ? Float64Array.from(base.wave.values, (n) => n * 3098e-6) : base.wave.millivolts
    }
  };
}
function bp3FilePolicy(o) {
  if (!o || o.profile !== "bp3-sdk139-stored") throw new ViatomError8("input");
  return {
    ...o,
    expectedVersion: viatomBound(o.expectedVersion, 0, 255),
    expectedType: viatomBound(o.expectedType, 0, 255),
    maxBytes: viatomBound(o.maxBytes ?? 4194304, 10, 67108864)
  };
}
function bp3IndexPolicy(o) {
  const p = bp3FilePolicy(o);
  if (!["users", "blood-pressure", "ecg"].includes(o.kind))
    throw new ViatomError8("input");
  return {
    ...p,
    kind: o.kind,
    maxRecords: viatomBound(o.maxRecords ?? 8192, 0, 65536)
  };
}
function snapshot(b, p, min) {
  if (!(b instanceof Uint8Array)) throw new ViatomError8("input");
  if (b.length < min) throw new ViatomError8("format");
  const raw = viatomBytes(b, min, p.maxBytes);
  if (raw[0] !== p.expectedVersion || raw[1] !== p.expectedType)
    throw new ViatomError8("format");
  return raw;
}
function decodeViatomBp3Index(b, o) {
  const p = bp3IndexPolicy(o), raw = snapshot(b, p, 10), width = p.kind === "blood-pressure" ? 38 : p.kind === "ecg" ? 46 : null, records = [];
  if (width && (raw.length - 10) % width) throw new ViatomError8("format");
  if (width && (raw.length - 10) / width > p.maxRecords)
    throw new ViatomError8("capacity");
  for (let at = 10; at < raw.length; ) {
    if (records.length >= p.maxRecords) throw new ViatomError8("capacity");
    if (raw.length - at < 2) throw new ViatomError8("format");
    const n = width ?? view2(raw).getUint16(at, true);
    if (!width && n < 94 || at + n > raw.length)
      throw new ViatomError8("format");
    const r = raw.slice(at, at + n), d = view2(r);
    if (p.kind === "users") records.push(decodeViatomCuffUser(r));
    else if (p.kind === "blood-pressure") {
      const { code21Raw, ...base } = decodeViatomCuffBpRow(r);
      records.push({
        ...base,
        levelRaw: code21Raw,
        durationRaw: d.getUint16(22, true),
        pulseOffsetRaw: d.getUint32(24, true),
        waveFlagCodeRaw: r[37],
        hasWave: r[37] === 1
      });
    } else {
      const { codeRaw, ...base } = decodeViatomCuffEcgRow(r);
      records.push({
        ...base,
        measureModeRaw: codeRaw,
        aiAnalysisRaw: r[26],
        aiAnalysisCode: text(r.subarray(27, 37)),
        aiAnalysisCodeRaw: r.slice(27, 37),
        offsetRaw: d.getUint32(37, true)
      });
    }
    at += n;
  }
  return {
    profile: p.profile,
    kind: p.kind,
    version: raw[0],
    fileType: raw[1],
    header: raw.slice(0, 10),
    raw,
    integrity: "unverified",
    records
  };
}
function bp3RecordingPolicy(o) {
  const p = bp3FilePolicy(o);
  if (!["ecg", "pressure"].includes(o.kind) || !o.context || !["native-counts", "sdk-0.003098"].includes(
    o.calibration ?? "native-counts"
  ) || o.kind === "pressure" && o.calibration === "sdk-0.003098")
    throw new ViatomError8("input");
  return {
    ...p,
    kind: o.kind,
    maxSamples: viatomBound(o.maxSamples ?? 2e6, 0, 8e6),
    calibration: o.calibration ?? "native-counts",
    context: {
      uid: viatomBound(o.context.uid, 0, 4294967295),
      timeRawSeconds: viatomBound(o.context.timeRawSeconds, 0, 4294967295)
    }
  };
}
function openViatomBp3Recording(b, o) {
  const p = bp3RecordingPolicy(o), ecg = p.kind === "ecg", header = ecg ? 10 : 138;
  if (!(b instanceof Uint8Array)) throw new ViatomError8("input");
  if (b.length < header) throw new ViatomError8("format");
  const wordBytes = ecg ? 2 : viatomNativeWordWidth(b);
  if ((b.length - header) % wordBytes) throw new ViatomError8("format");
  const samples = (b.length - header) / wordBytes;
  if (samples > p.maxSamples) throw new ViatomError8("capacity");
  const raw = snapshot(b, p, header), d = view2(raw), timeRawSeconds = d.getUint32(ecg ? 2 : 12, true);
  if (timeRawSeconds !== p.context.timeRawSeconds)
    throw new ViatomError8("ownership");
  const config = ecg ? null : decodeViatomNativeWordConfig(raw);
  const metadata = {
    profile: p.profile,
    kind: p.kind,
    version: raw[0],
    fileType: raw[1],
    bytes: raw.length,
    samples,
    header: raw.slice(0, header),
    timeRawSeconds,
    clockBasis: "native-seconds-unresolved",
    context: p.context,
    association: "caller-index-context-time-matched",
    integrity: "unverified",
    config,
    sampleRateHz: ecg ? 125 : null,
    durationSeconds: ecg ? samples / 125 : null,
    sdkTruncatedDurationSeconds: ecg ? Math.trunc(samples / 125) : null
  };
  let position = 0, closed = false;
  const check = () => {
    if (closed) throw new ViatomError8("closed");
  };
  return {
    get closed() {
      return closed;
    },
    metadata() {
      check();
      return structuredClone(metadata);
    },
    bytes() {
      check();
      return raw.slice();
    },
    close() {
      closed = true;
    },
    readBlock(requested = 256) {
      check();
      const n = viatomBound(requested, 1, 4096), start = position, count = Math.min(n, samples - position);
      position += count;
      const bytes = raw.slice(
        header + start * wordBytes,
        header + (start + count) * wordBytes
      ), v = view2(bytes);
      if (ecg) {
        const values = new Int16Array(count), millivolts = p.calibration === "sdk-0.003098" ? new Float64Array(count) : null;
        for (let i = 0; i < count; i++) {
          values[i] = v.getInt16(i * 2, true);
          if (millivolts) millivolts[i] = values[i] * 3098e-6;
        }
        return {
          start,
          count,
          done: position === samples,
          data: {
            values,
            millivolts,
            raw: bytes,
            sampleRateHz: 125,
            unit: "native-count",
            startSample: start,
            clockBasis: "sample-index",
            validity: "not-specified"
          }
        };
      }
      return {
        start,
        count,
        done: position === samples,
        data: readViatomNativeWords(bytes, wordBytes, start)
      };
    }
  };
}

// src/integrations/viatom/bp3/native.ts
import { ViatomError as ViatomError15, viatomGatt as viatomGatt4 } from "../viatom-types.js";

// src/integrations/viatom/request-session.ts
import {
  ViatomError as ViatomError11,
  viatomGatt as viatomGatt2
} from "../viatom-types.js";

// src/integrations/viatom/command-session.ts
import {
  openCommandGatt
} from "../command-gatt.js";
import { ViatomError as ViatomError10, viatomGatt } from "../viatom-types.js";
import { viatomLinkOwners as owners } from "../viatom-ownership.js";

// src/integrations/viatom/bounded-queue.ts
import { ViatomError as ViatomError9 } from "../viatom-types.js";
function createViatomQueue(capacity) {
  const slots = new Array(viatomBound(capacity, 1, 65536));
  let head = 0, size = 0;
  return {
    get size() {
      return size;
    },
    push(value) {
      if (size === capacity) throw new ViatomError9("capacity");
      slots[(head + size++) % capacity] = value;
    },
    shift() {
      if (!size) return null;
      const value = slots[head];
      slots[head] = void 0;
      head = (head + 1) % capacity;
      size--;
      return value;
    },
    clear() {
      const discarded = size;
      slots.fill(void 0);
      head = 0;
      size = 0;
      return discarded;
    }
  };
}

// src/integrations/viatom/command-session.ts
function createViatomCommandSession(input) {
  const o = {
    ...input,
    protocol: input.protocol ? { ...input.protocol } : viatomGatt.oxy
  };
  if (typeof o.expectedDeviceId !== "string" || !o.expectedDeviceId || o.expectedDeviceId.length > 256 || [o.device, o.openLink].filter(Boolean).length !== 1 || typeof o.initialize !== "function" || o.openLink !== void 0 && typeof o.openLink !== "function" || typeof o.encode !== "function" || typeof o.matches !== "function" || typeof o.validate !== "function" || !o.decoder || typeof o.decoder.push !== "function" || o.onUnsolicited !== void 0 && typeof o.onUnsolicited !== "function")
    throw new ViatomError10("input");
  const timeout = viatomBound(o.timeoutMs ?? 5e3, 1, 3e5), closeTimeout = viatomBound(o.closeTimeoutMs ?? 2e3, 1, 3e4), pause = viatomBound(o.writePauseMs ?? 0, 0, 1e3), decoder = o.decoder, life = new AbortController(), pending = /* @__PURE__ */ new Set(), transformCapacity = viatomBound(o.maxPendingFrames ?? 32, 1, 4096), transformBudget = viatomBound(o.maxPendingBytes ?? 1048576, 1, 67108864), transforms = o.transformFrame ? createViatomQueue(transformCapacity) : void 0, sensitive = new Set(o.sensitiveCommands ?? []);
  if (o.transformFrame !== void 0 && (typeof o.transformFrame !== "function" || typeof o.frameBytes !== "function") || o.dispose !== void 0 && typeof o.dispose !== "function" || [...sensitive].some((n) => !Number.isInteger(n) || n < 0 || n > 255))
    throw new ViatomError10("input");
  let transforming = false, inFlightBytes = 0, pendingTransformFrames = 0, pendingTransformBytes = 0;
  if (o.signal?.aborted) throw new ViatomError10("aborted");
  let sequence = viatomBound(o.initialSequence ?? 0, 0, 254), link, owned = false, closed = false, busy = false, frames = 0, failure, closing, request;
  const normalize = (e) => e instanceof ViatomError10 ? e : new ViatomError10("transport");
  const check = () => {
    if (closed)
      throw failure ?? new ViatomError10(o.signal?.aborted ? "aborted" : "closed");
  };
  const track = (p) => {
    pending.add(p);
    void p.finally(() => pending.delete(p)).catch(() => {
    });
    return p;
  };
  const fail = (e) => {
    failure ??= e ? normalize(e) : new ViatomError10("transport");
    request?.reject(failure);
    void close();
  };
  async function bounded2(fn, ms = timeout) {
    check();
    let timer, cancelled;
    try {
      return await Promise.race([
        track(
          Promise.resolve().then(() => {
            check();
            return fn();
          })
        ),
        new Promise((_, reject) => {
          timer = setTimeout(() => {
            failure ??= new ViatomError10("deadline");
            reject(failure);
            void close();
          }, ms);
        }),
        new Promise((_, reject) => {
          cancelled = () => reject(
            failure ?? new ViatomError10(o.signal?.aborted ? "aborted" : "closed")
          );
          life.signal.addEventListener("abort", cancelled, { once: true });
          if (life.signal.aborted) cancelled();
        })
      ]);
    } finally {
      clearTimeout(timer);
      if (cancelled) life.signal.removeEventListener("abort", cancelled);
    }
  }
  const eraseSensitive = (frame) => {
    if (sensitive.has(frame.command ?? -1)) {
      frame.payload?.fill(0);
      frame.raw?.fill(0);
    }
  };
  function deliver(stamped) {
    check();
    const r = request;
    if (r && stamped.command === r.command) {
      if (!o.matches(stamped, r.sequence)) throw new ViatomError10("ownership");
      o.validate(stamped);
      request = void 0;
      r.resolve(stamped);
    } else if (!o.onUnsolicited?.(stamped)) throw new ViatomError10("ownership");
  }
  async function drainTransforms() {
    if (transforming || closed) return;
    transforming = true;
    try {
      while (!closed) {
        const slot = transforms.shift();
        if (!slot) break;
        inFlightBytes = slot.bytes;
        try {
          const frame = await bounded2(
            async () => o.transformFrame(slot.frame)
          );
          check();
          deliver(frame);
        } catch (e) {
          eraseSensitive(slot.frame);
          throw e;
        } finally {
          pendingTransformFrames--;
          pendingTransformBytes -= slot.bytes;
          inFlightBytes = 0;
        }
      }
    } catch (e) {
      fail(e);
    } finally {
      transforming = false;
    }
  }
  function receive(bytes, nativeReceiptTimeMs, channel) {
    if (closed) return;
    const receivedTimeMs = nativeReceiptTimeMs ?? Date.now();
    let parsed = [];
    try {
      if (!Number.isSafeInteger(receivedTimeMs)) throw new ViatomError10("input");
      parsed = decoder.push(bytes, channel);
      for (const frame of parsed) {
        frames++;
        const stamped = { ...frame, receivedTimeMs };
        if (transforms) {
          const charge = o.frameBytes(stamped);
          if (!Number.isSafeInteger(charge) || charge < 1)
            throw new ViatomError10("input");
          if (pendingTransformFrames >= transformCapacity || charge > transformBudget - pendingTransformBytes)
            throw new ViatomError10("capacity");
          transforms.push({ frame: stamped, bytes: charge });
          pendingTransformFrames++;
          pendingTransformBytes += charge;
        } else deliver(stamped);
      }
      if (transforms) void drainTransforms();
      if ((o.rejectPartialWithoutRequest ?? true) && !request && decoder.bufferedBytes)
        throw new ViatomError10("ownership");
    } catch (e) {
      for (const frame of parsed) eraseSensitive(frame);
      fail(e);
    }
  }
  function waitPause() {
    return track(
      new Promise((resolve, reject) => {
        const finish = () => {
          clearTimeout(timer);
          life.signal.removeEventListener("abort", abort2);
          resolve();
        }, abort2 = () => {
          clearTimeout(timer);
          life.signal.removeEventListener("abort", abort2);
          reject(failure ?? new ViatomError10("closed"));
        }, timer = setTimeout(finish, pause);
        life.signal.addEventListener("abort", abort2, { once: true });
        if (life.signal.aborted) abort2();
      })
    );
  }
  async function writePacket(bytes, sensitive2 = false) {
    const width = Math.min(20, link.maxWriteBytes);
    for (let p = 0; p < bytes.length; p += width) {
      check();
      const part = bytes.slice(p, p + width);
      try {
        await track(link.write(part));
      } finally {
        if (sensitive2) part.fill(0);
      }
      if (p + width < bytes.length && pause) await waitPause();
    }
  }
  async function send(command, body = new Uint8Array()) {
    check();
    if (request) throw new ViatomError10("busy");
    const seq = sequence;
    sequence = (sequence + 1) % 255;
    let bytes;
    try {
      await bounded2(async () => {
        try {
          bytes = await o.encode(command, seq, body);
          await writePacket(bytes, sensitive.has(command));
        } finally {
          if (sensitive.has(command)) bytes?.fill(0);
        }
      });
    } finally {
      if (sensitive.has(command)) bytes?.fill(0);
    }
    check();
    return { raw: bytes, acknowledgement: "transport-write-only" };
  }
  const exchange = async (command, body = new Uint8Array(), override) => {
    check();
    if (request) throw new ViatomError10("busy");
    const seq = override === void 0 ? sequence : viatomBound(override, 0, 255);
    if (override === void 0) sequence = (sequence + 1) % 255;
    let bytes;
    const result = await bounded2(async () => {
      try {
        bytes = await o.encode(command, seq, body);
        check();
        let resolve, reject;
        const reply = new Promise((a, b) => {
          resolve = a;
          reject = b;
        });
        void reply.catch(() => {
        });
        request = { command, sequence: seq, resolve, reject };
        await writePacket(bytes, sensitive.has(command));
        return await reply;
      } finally {
        request = void 0;
        if (sensitive.has(command)) bytes?.fill(0);
      }
    });
    check();
    return result;
  };
  const abort = () => {
    void close();
  };
  o.signal?.addEventListener("abort", abort, { once: true });
  const ready = (async () => {
    link = await bounded2(async () => {
      const candidate = await (o.openLink ? o.openLink(life.signal, fail) : openCommandGatt(
        {
          device: o.device,
          expectedDeviceId: o.expectedDeviceId,
          protocol: o.protocol,
          Error: ViatomError10
        },
        life.signal,
        fail
      ));
      if (closed) {
        if (candidate && typeof candidate.close === "function" && !owners.has(candidate))
          await candidate.close();
        throw new ViatomError10("closed");
      }
      return candidate;
    });
    if (!link || typeof link !== "object" || typeof link.close !== "function")
      throw new ViatomError10("input");
    if (owners.has(link)) throw new ViatomError10("ownership");
    owners.add(link);
    owned = true;
    if (typeof link.subscribe !== "function" || typeof link.write !== "function" || typeof link.closed !== "boolean")
      throw new ViatomError10("input");
    if (link.closed) throw new ViatomError10("ownership");
    if (link.id !== o.expectedDeviceId) throw new ViatomError10("ownership");
    viatomBound(link.maxWriteBytes, 1, 512);
    await bounded2(() => link.ready);
    await bounded2(() => link.subscribe(receive));
    await o.initialize(exchange);
    check();
  })().catch((e) => {
    throw normalize(e);
  });
  void ready.catch(fail);
  function close() {
    if (closing) return closing;
    closed = true;
    decoder.reset?.();
    if (transforms) {
      let slot;
      while (slot = transforms.shift()) eraseSensitive(slot.frame);
      pendingTransformFrames = inFlightBytes ? 1 : 0;
      pendingTransformBytes = inFlightBytes;
    }
    o.signal?.removeEventListener("abort", abort);
    request?.reject(
      failure ?? new ViatomError10(o.signal?.aborted ? "aborted" : "closed")
    );
    request = void 0;
    closing = new Promise(
      (resolve) => {
        let done = false;
        const finish = (forced, linkClosed) => {
          if (done) return;
          done = true;
          clearTimeout(timer);
          resolve({ forced, linkClosed });
        }, timer = setTimeout(() => {
          if (owned || !link) life.abort();
          void Promise.resolve().then(() => o.dispose?.()).catch(() => {
          });
          if (owned) void link?.close().catch(() => {
          });
          finish(true, false);
        }, closeTimeout);
        void Promise.resolve().then(async () => {
          if (owned || !link) life.abort();
          const disposal = o.dispose ? Promise.resolve().then(() => o.dispose()).catch(() => false) : void 0;
          let forced = false, linkClosed = false;
          if (owned && link) {
            try {
              const r = await link.close();
              forced = r.forced !== false;
              linkClosed = !forced && link.closed;
            } catch {
              forced = true;
            }
          }
          if (linkClosed) {
            await Promise.allSettled([...pending]);
            if (!done) owners.delete(link);
          } else if (!link && pending.size) forced = true;
          if (disposal && !await disposal) forced = true;
          finish(forced, linkClosed);
        }).catch(() => finish(true, false));
      }
    );
    return closing;
  }
  async function operation(fn, signal) {
    check();
    if (busy) throw new ViatomError10("busy");
    busy = true;
    const cancelled = () => fail(new ViatomError10("aborted"));
    signal?.addEventListener("abort", cancelled, { once: true });
    try {
      if (signal?.aborted) cancelled();
      await ready;
      check();
      const result = await fn();
      check();
      return result;
    } catch (e) {
      void close();
      throw normalize(e);
    } finally {
      signal?.removeEventListener("abort", cancelled);
      busy = false;
    }
  }
  return Object.freeze({
    ready,
    get closed() {
      return closed;
    },
    exchange,
    send,
    signal: life.signal,
    operation,
    bounded: bounded2,
    fail,
    check,
    close,
    stats: () => ({
      frames,
      ...transforms ? { pendingTransformFrames, pendingTransformBytes } : {}
    })
  });
}

// src/integrations/viatom/request-session.ts
function createViatomRequestSession(input, pushBinding) {
  const o = { ...input };
  if (![
    "er1",
    "er2",
    "er3",
    "ecn",
    "lepod",
    "bp2",
    "bp2w",
    "lpbp2w",
    "bp3"
  ].includes(o.family) || !["echo-request", "preserve"].includes(o.responseCounter ?? "echo-request"))
    throw new ViatomError11("input");
  const responseStatus = viatomBound(o.responseStatus, 0, 255);
  if (o.accessRequiredStatus !== void 0)
    viatomBound(o.accessRequiredStatus, 0, 255);
  return createViatomCommandSession({
    ...o,
    protocol: viatomGatt2.oxy,
    // Separate internal argument prevents untyped caller option spreads from enabling push in demand facades.
    onUnsolicited: pushBinding,
    rejectPartialWithoutRequest: !pushBinding,
    decoder: createViatomDecoder(o.family, o.maxPayloadBytes),
    encode: (command, sequence, body) => encodeViatomRequest(o.family, command, sequence, body),
    matches: (frame, sequence) => (o.responseCounter ?? "echo-request") === "preserve" || frame.sequence === sequence,
    validate: (frame) => {
      if (frame.status !== responseStatus)
        throw new ViatomError11(
          frame.status === o.accessRequiredStatus ? "access-required" : "device",
          frame.status
        );
    }
  });
}

// src/integrations/viatom/file-transfer.ts
import { ViatomError as ViatomError13 } from "../viatom-types.js";

// src/integrations/viatom/files.ts
import {
  ViatomError as ViatomError12
} from "../viatom-types.js";
function encodeViatomFileName(family, name) {
  const limit = family === "oxy" ? 64 : family === "oxy2" ? 16 : 0;
  if (!limit || typeof name !== "string" || name.length < 1 || name.length > limit || !/^[A-Za-z0-9_.-]+$/.test(name) || name === "." || name === "..")
    throw new ViatomError12("input");
  const bytes = new TextEncoder().encode(name), out = new Uint8Array(family === "oxy" ? bytes.length + 1 : 20);
  out.set(bytes);
  return out;
}

// src/integrations/viatom/file-transfer.ts
var fileOptionKeys = /* @__PURE__ */ new Set([
  "maxBytes",
  "maxChunks",
  "timeoutMs",
  "signal",
  "onChunk"
]);
function createViatomFileTransfer(session, source, family, policy = {}) {
  const exchange = policy.exchange ?? session.exchange, [startCommand, dataCommand, endCommand] = policy.commands ?? [
    242,
    243,
    244
  ];
  let state = "none";
  return {
    fileReadClosed: () => state === "none" ? null : state === "closed",
    async readFile(selection, options = {}) {
      if (!options || typeof options !== "object" || Array.isArray(options) || Reflect.ownKeys(options).some((k) => !fileOptionKeys.has(k)))
        throw new ViatomError13("input");
      const name = policy.displayName ? policy.displayName(selection) : selection;
      if (typeof name !== "string" || !name) throw new ViatomError13("input");
      const body = policy.encodeName ? policy.encodeName(selection) : encodeViatomFileName("oxy2", selection), max = viatomBound(options.maxBytes ?? 4194304, 1, 67108864), maxChunks = viatomBound(options.maxChunks ?? 8192, 1, 65536), duration = viatomBound(options.timeoutMs ?? 12e4, 1, 36e5), signal = options.signal, onChunk = options.onChunk;
      if (onChunk !== void 0 && typeof onChunk !== "function")
        throw new ViatomError13("input");
      if (signal?.aborted) throw new ViatomError13("aborted");
      return session.operation(async () => {
        const timer = setTimeout(
          () => session.fail(new ViatomError13("deadline")),
          duration
        );
        let end, attempted = false;
        try {
          attempted = true;
          state = "possibly-open";
          const start = await exchange(startCommand, body);
          if (policy.sizeReplyBytes ? start.payload.length !== policy.sizeReplyBytes : start.payload.length < 4)
            throw new ViatomError13("format");
          const size = new DataView(
            start.payload.buffer,
            start.payload.byteOffset,
            start.payload.byteLength
          ).getUint32(0, true);
          if (!size) throw new ViatomError13("format");
          if (size > max) throw new ViatomError13("capacity");
          const bytes = new Uint8Array(size);
          let offset = 0, chunks = 0;
          while (offset < size) {
            if (chunks >= maxChunks) throw new ViatomError13("capacity");
            const position = new Uint8Array(4);
            new DataView(position.buffer).setUint32(0, offset, true);
            const frame = await exchange(dataCommand, position), n = frame.payload.length;
            if (!n || n > size - offset) throw new ViatomError13("format");
            bytes.set(frame.payload, offset);
            if (onChunk)
              await session.bounded(async () => {
                await onChunk({
                  source,
                  family,
                  name,
                  offset,
                  total: size,
                  block: chunks,
                  done: offset + n === size,
                  raw: frame
                });
              });
            offset += n;
            chunks++;
          }
          end = await exchange(endCommand);
          state = "closed";
          return {
            source,
            family,
            name,
            bytes,
            declaredBytes: size,
            chunks,
            start,
            end,
            complete: true
          };
        } finally {
          try {
            if (attempted && !end && !session.closed) {
              await exchange(endCommand);
              state = "closed";
            }
          } finally {
            clearTimeout(timer);
          }
        }
      }, signal);
    }
  };
}

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/viatom/bp2/native.ts
import { ViatomError as ViatomError14, viatomGatt as viatomGatt3 } from "../viatom-types.js";
var viatomBp2Gatt = viatomGatt3.oxy;
function snapshotBp2Native(input) {
  bp2DecodePolicy(input);
  const p = input.expectedInfo;
  if (typeof input.expectedDeviceId !== "string" || !input.expectedDeviceId || input.expectedDeviceId.length > 256 || [input.device, input.openLink].filter(Boolean).length !== 1 || input.openLink !== void 0 && typeof input.openLink !== "function" || !p || typeof p.serial !== "string" || !/^[\x20-\x7e]{1,18}$/.test(p.serial) || typeof p.branch !== "string" || !/^[\x20-\x7e]{8}$/.test(p.branch) || !Array.isArray(p.firmware) || p.firmware.length !== 4 || [...p.firmware].some((n) => !Number.isInteger(n) || n < 0 || n > 255) || !["echo-request", "preserve"].includes(input.responseCounter)) throw new ViatomError14("input");
  viatomBound(p.deviceType, 0, 65535);
  viatomBound(input.responseStatus, 0, 255);
  viatomBound(input.timeoutMs ?? 5e3, 1, 3e5);
  viatomBound(input.closeTimeoutMs ?? 2e3, 1, 3e4);
  viatomBound(input.maxPayloadBytes ?? 8192, 1, 65535);
  viatomBound(input.writePauseMs ?? 0, 0, 1e3);
  return { ...input, source: createSource({ ...input.source, deviceId: input.expectedDeviceId }), expectedInfo: { serial: p.serial, branch: p.branch, firmware: [p.firmware[0], p.firmware[1], p.firmware[2], p.firmware[3]], deviceType: p.deviceType } };
}

// src/integrations/viatom/bp3/native.ts
var viatomBp3Gatt = viatomGatt4.oxy;
function snapshotBp3(input) {
  bp3Policy(input);
  if (![
    "BP3A",
    "BP3B",
    "BP3C",
    "BP3D",
    "BP3E",
    "BP3F",
    "BP3G",
    "BP3H",
    "BP3K",
    "BP3L",
    "BP3Z"
  ].includes(input.model))
    throw new ViatomError15("input");
  return {
    ...snapshotBp2Native({ ...input, profile: "bp2-sdk139-rt" }),
    profile: "bp3-sdk139-rt",
    model: input.model
  };
}
function createViatomBp3(input) {
  const o = snapshotBp3(input);
  let info, infoResponse, polls = 0, statusReads = 0;
  const pin = (frame) => {
    const value = decodeViatomBp3Info(frame.payload), p = o.expectedInfo;
    if (value.serial !== p.serial || new TextDecoder().decode(value.branchBytes) !== p.branch || value.deviceType !== p.deviceType || value.firmware.some((n, i) => n !== p.firmware[i]))
      throw new ViatomError15("ownership");
    info = value;
    infoResponse = frame;
    return structuredClone(value);
  };
  const session = createViatomRequestSession({
    ...o,
    family: "bp3",
    initialSequence: 0,
    initialize: async (exchange) => {
      pin(await exchange(225));
    }
  });
  const transfer = createViatomFileTransfer(session, o.source, "bp3", {
    sizeReplyBytes: 4
  });
  const clock = (frame) => ({
    kind: "utc-ms",
    timeMs: frame.receivedTimeMs
  });
  let closing;
  return Object.freeze({
    ready: session.ready,
    get closed() {
      return session.closed;
    },
    metadata() {
      if (!info) throw new ViatomError15("closed");
      return {
        profile: o.profile,
        model: o.model,
        deviceId: o.expectedDeviceId,
        info: structuredClone(info),
        infoResponse: structuredClone(infoResponse),
        mode: "readonly-demand",
        responseStatus: o.responseStatus,
        responseCounter: o.responseCounter,
        calibration: o.calibration ?? "native-counts",
        documentedLiveEcgRateHz: 125,
        automaticPolling: false
      };
    },
    getInfo: () => session.operation(async () => pin(await session.exchange(225))),
    getBattery: () => session.operation(async () => {
      const frame = await session.exchange(228);
      return { data: decodeViatomBattery(frame.payload), frame };
    }),
    getConfig: () => session.operation(async () => {
      const frame = await session.exchange(0);
      return { data: decodeViatomBp3Config(frame.payload), frame };
    }),
    async readIndex(options) {
      const p = bp3IndexPolicy(options), d = { ...options.download }, name = {
        users: "user.list",
        "blood-pressure": "bp.list",
        ecg: "ecg.list"
      }[p.kind];
      const download = await transfer.readFile(name, {
        ...d,
        maxBytes: Math.min(d.maxBytes ?? p.maxBytes, p.maxBytes)
      });
      return { data: decodeViatomBp3Index(download.bytes, p), download };
    },
    readFile: (name, options) => transfer.readFile(name, options),
    getStatus: () => session.operation(async () => {
      const frame = await session.exchange(6);
      statusReads++;
      return {
        kind: "bp3-status",
        source: o.source,
        data: decodeViatomBp3Status(frame.payload, o),
        frame,
        clock: clock(frame),
        clockBasis: "host-receipt"
      };
    }),
    read: () => session.operation(async () => {
      const frame = await session.exchange(8), data = decodeViatomBp3Live(frame.payload, o);
      return {
        kind: "bp3-live",
        source: o.source,
        index: polls++,
        data,
        frame,
        clock: clock(frame),
        clockBasis: "host-receipt"
      };
    }),
    stats: () => ({ ...session.stats(), polls, statusReads }),
    close: () => closing ??= session.close().then((r) => ({
      ...r,
      nativeAcquisitionStopped: false,
      fileReadClosed: transfer.fileReadClosed()
    }))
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

// src/integrations/viatom/bp3/device.ts
import { ViatomError as ViatomError16 } from "../viatom-types.js";
function viatomBp3Device(mapping, input) {
  if (!mapping || !Object.keys(mapping).length || Object.entries(mapping).some(
    ([k, v]) => ![
      "pressure",
      "ecg",
      "heartRate",
      "bloodPressure",
      "events",
      "profile"
    ].includes(k) || v !== true
  ))
    throw new ViatomError16("input");
  const o = snapshotBp3(input), routes = Object.fromEntries(
    Object.keys(mapping).map((key) => [
      key,
      {
        read: async (c) => key === "profile" ? { kind: "bp3-profile", profile: c.metadata() } : c.read(),
        select: (reading) => {
          if (reading.kind === "bp3-profile") return reading.profile;
          const p = reading.data.parameter;
          if (key === "pressure")
            return p.kind === "bp-measuring" || p.kind === "bp-result" || p.kind === "bp-ecg-measuring" ? {
              pressureRaw: p.pressureRaw,
              sdkPressure: p.sdkPressure,
              pressureUnit: p.pressureUnit,
              phase: p.kind
            } : void 0;
          if (key === "ecg")
            return (p.kind === "ecg-measuring" || p.kind === "ecg-result" || p.kind === "bp-ecg-measuring") && reading.data.wave.sampleCount ? reading.data.wave : void 0;
          if (key === "bloodPressure")
            return p.kind === "bp-result" ? p : void 0;
          if (key === "heartRate" && p.kind !== "opaque") {
            const ecg = p.kind === "ecg-measuring" || p.kind === "ecg-result" || p.kind === "bp-ecg-measuring";
            return {
              values: Uint16Array.of(ecg ? p.heartRate : p.pulseRate),
              unit: "bpm",
              origin: ecg ? "ecg" : "pulse",
              validity: "not-specified",
              clockBasis: "host-receipt"
            };
          }
          if (key === "events")
            return {
              data: {
                events: [
                  {
                    clock: reading.clock,
                    code: {
                      system: "viatom/bp3-parameter",
                      value: p.type
                    },
                    channel: p.kind
                  }
                ]
              },
              raw: [reading]
            };
        }
      }
    ])
  );
  return pullDevice({
    id: "viatom:bp3-sdk139-rt",
    transport: o.source.transport,
    routes,
    connect: (_values, signal) => createViatomBp3({ ...o, signal })
  });
}

// src/integrations/viatom/bp3/index-device.ts
import { ViatomError as ViatomError18 } from "../viatom-types.js";

// src/integrations/viatom/file-acquisition.ts
import { ViatomError as ViatomError17 } from "../viatom-types.js";
function prepareViatomFileAcquisition(input, maxBytes, snapshot2, open) {
  if (!input || (input.native !== void 0 ? !input.native || input.bytes !== void 0 : !(input.bytes instanceof Uint8Array)))
    throw new ViatomError17("input");
  const source = createSource({
    ...input.source,
    ...input.native ? { deviceId: input.native.expectedDeviceId } : {}
  }), native = input.native ? snapshot2(input.native, source) : null, name = input.native?.fileName, download = { ...input.native?.download };
  const body = input.bytes === void 0 ? void 0 : (() => {
    if (typeof SharedArrayBuffer !== "undefined" && input.bytes.buffer instanceof SharedArrayBuffer)
      throw new ViatomError17("input");
    if (input.bytes.length > maxBytes) throw new ViatomError17("capacity");
    return new Uint8Array(input.bytes);
  })();
  if (native) {
    encodeViatomFileName("oxy2", name);
    viatomBound(download.maxBytes ?? maxBytes, 1, 67108864);
    viatomBound(download.maxChunks ?? 8192, 1, 65536);
    viatomBound(download.timeoutMs ?? 12e4, 1, 36e5);
    if (download.onChunk !== void 0 && typeof download.onChunk !== "function")
      throw new ViatomError17("input");
  }
  return {
    source,
    async acquire(signal) {
      if (signal.aborted) throw new ViatomError17("aborted");
      if (!native) return { bytes: body, receipt: null };
      const c = open(native, source, signal);
      let file, metadata, failed = false, error;
      try {
        await c.ready;
        file = await c.readFile(name, {
          ...download,
          maxBytes: Math.min(download.maxBytes ?? maxBytes, maxBytes),
          signal
        });
        metadata = c.metadata();
      } catch (e) {
        failed = true;
        error = e;
      }
      const close = await c.close();
      if (failed) throw error;
      if (signal.aborted) throw new ViatomError17("aborted");
      if (close.forced || !close.linkClosed || close.fileReadClosed !== true)
        throw new ViatomError17("transport");
      const { bytes, ...rest } = file;
      return { bytes, receipt: { metadata, download: rest, close } };
    }
  };
}

// src/integrations/viatom/bp3/acquisition.ts
function bp3Acquisition(input, maxBytes) {
  return prepareViatomFileAcquisition(
    input,
    maxBytes,
    (native, source) => snapshotBp3({ ...native, source }),
    (native, source, signal) => createViatomBp3({ ...native, source, signal })
  );
}

// src/integrations/viatom/bp3/index-device.ts
function viatomBp3IndexDevice(mapping, input) {
  const p = bp3IndexPolicy(input), uid = viatomBound(input.expectedUid, 0, 4294967295), batch = viatomBound(input.batchRecords ?? 64, 1, 4096);
  if (!["blood-pressure", "ecg"].includes(p.kind) || !mapping || !Object.keys(mapping).length || Object.entries(mapping).some(
    ([k, v]) => ![
      "heartRate",
      "profile",
      ...p.kind === "blood-pressure" ? ["bloodPressure"] : []
    ].includes(k) || v !== true
  ))
    throw new ViatomError18("input");
  const native = input.native;
  const a = bp3Acquisition(
    native !== void 0 ? {
      ...input,
      native: native && {
        ...native,
        fileName: p.kind === "ecg" ? "ecg.list" : "bp.list"
      }
    } : input,
    p.maxBytes
  );
  const routes = Object.fromEntries(
    Object.keys(mapping).map((key) => [
      key,
      {
        readerKey: key === "profile" ? "profile" : "records",
        read: async (c) => {
          const metadata = c.profile();
          if (key === "profile")
            return { source: a.source, metadata, kind: "profile", done: true };
          const block = c.readBlock(batch);
          return {
            source: a.source,
            metadata,
            kind: "records",
            block,
            done: block.done
          };
        },
        select: (r) => {
          if (r.kind === "profile") return r.metadata;
          if (!r.block.count) return;
          if (key === "bloodPressure") return { records: r.block.records };
          return {
            values: Uint16Array.from(
              r.block.records,
              (row) => row.kind === "blood-pressure" ? row.pulseRate : row.heartRate
            ),
            unit: "bpm",
            origin: "recording-summary",
            validity: "not-specified",
            clockBasis: "record-index"
          };
        }
      }
    ])
  );
  return pullDevice({
    id: `viatom:bp3-${p.kind}-index`,
    transport: a.source.transport,
    routes,
    isDone: (r) => r.done,
    connect: async (_values, signal) => {
      const { bytes, receipt } = await a.acquire(signal), index = decodeViatomBp3Index(bytes, p), rows = index.records.filter((r) => r.uid === uid);
      let position = 0, closed = false;
      const check = () => {
        if (closed) throw new ViatomError18("closed");
      };
      return {
        get closed() {
          return closed;
        },
        profile() {
          check();
          return {
            profile: p.profile,
            kind: p.kind,
            version: index.version,
            fileType: index.fileType,
            header: index.header.slice(),
            expectedUid: uid,
            selectedRecords: rows.length,
            integrity: "unverified",
            clockBasis: "native-seconds-unresolved"
          };
        },
        readBlock(requested = batch) {
          check();
          const n = viatomBound(requested, 1, 4096), start = position, count = Math.min(n, rows.length - position);
          position += count;
          return {
            start,
            count,
            done: position === rows.length,
            records: structuredClone(rows.slice(start, start + count))
          };
        },
        index() {
          check();
          return structuredClone(index);
        },
        acquisition: () => receipt ? structuredClone(receipt) : null,
        close() {
          closed = true;
        }
      };
    }
  });
}

// src/integrations/viatom/bp3/recording-device.ts
import { ViatomError as ViatomError19 } from "../viatom-types.js";
function viatomBp3RecordingDevice(mapping, input) {
  const p = bp3RecordingPolicy(input), metric = p.kind === "ecg" ? "ecg" : "pressure", batch = viatomBound(input.batchSamples ?? 256, 1, 4096), a = bp3Acquisition(input, p.maxBytes);
  if (!mapping || !Object.keys(mapping).length || Object.entries(mapping).some(
    ([k, v]) => ![metric, "profile"].includes(k) || v !== true
  ))
    throw new ViatomError19("input");
  const routes = Object.fromEntries(
    Object.keys(mapping).map((key) => [
      key,
      {
        read: async (c) => {
          const metadata = c.metadata();
          if (key === "profile")
            return { source: a.source, metadata, kind: "profile", done: true };
          const block = c.readBlock(batch);
          return {
            source: a.source,
            metadata,
            kind: "data",
            block,
            done: block.done
          };
        },
        select: (r) => r.kind === "profile" ? r.metadata : r.block.count ? r.block.data : void 0
      }
    ])
  );
  return pullDevice({
    id: `viatom:bp3-stored-${metric}`,
    transport: a.source.transport,
    routes,
    isDone: (r) => r.done,
    connect: async (_values, signal) => {
      const { bytes, receipt } = await a.acquire(signal), r = openViatomBp3Recording(bytes, p);
      return {
        get closed() {
          return r.closed;
        },
        metadata: r.metadata,
        bytes: r.bytes,
        readBlock: r.readBlock,
        close: r.close,
        acquisition: () => receipt ? structuredClone(receipt) : null
      };
    }
  });
}
export {
  ViatomError20 as ViatomError,
  createViatomBp3,
  decodeViatomBp3Config,
  decodeViatomBp3Index,
  decodeViatomBp3Info,
  decodeViatomBp3Live,
  decodeViatomBp3Status,
  openViatomBp3Recording,
  viatomBp3Device,
  viatomBp3Gatt,
  viatomBp3IndexDevice,
  viatomBp3RecordingDevice
};
