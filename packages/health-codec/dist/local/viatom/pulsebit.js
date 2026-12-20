// src/integrations/viatom/pulsebit/types.ts
var viatomPulsebitModels = Object.freeze({
  Pulsebit: Object.freeze({ sdkModelId: 9 }),
  HHM4: Object.freeze({ sdkModelId: 76 })
});

// src/integrations/viatom/pulsebit/recording.ts
import { ViatomError as ViatomError4 } from "../viatom-types.js";

// src/integrations/viatom/info38.ts
import { ViatomError } from "../viatom-types.js";
function readViatomInfo38(raw, serialPolicy = "ascii") {
  if (raw.length < 38) throw new ViatomError("format");
  const sn = serialPolicy === "ascii" ? raw[37] : Math.min(raw[37], 18);
  if (sn > 18 || 38 + sn > raw.length) throw new ViatomError("format");
  const serialBytes = raw.slice(38, 38 + sn);
  if (serialPolicy === "ascii" && serialBytes.some((b) => b < 32 || b > 126))
    throw new ViatomError("format");
  const word = (bytes, at) => bytes[at] | bytes[at + 1] << 8;
  return {
    hardware: raw[0],
    firmware: [raw[4], raw[3], raw[2], raw[1]],
    bootloader: [raw[8], raw[7], raw[6], raw[5]],
    branchBytes: raw.slice(9, 17),
    fileVersion: raw[17],
    projectId: word(raw, 18),
    deviceType: word(raw, 20),
    protocolBytes: [raw[22], raw[23]],
    calendar: {
      year: word(raw, 24),
      month: raw[26],
      day: raw[27],
      hour: raw[28],
      minute: raw[29],
      second: raw[30]
    },
    maxPacketLength: word(raw, 31),
    serial: new TextDecoder().decode(serialBytes),
    serialBytes,
    raw
  };
}

// src/integrations/viatom/codec.ts
import {
  ViatomError as ViatomError2
} from "../viatom-types.js";
var viatomBound = (n, min, max) => {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new ViatomError2("input");
  return n;
};
function viatomBytes(input, min = 0, max = 65535) {
  if (!(input instanceof Uint8Array) || typeof SharedArrayBuffer !== "undefined" && input.buffer instanceof SharedArrayBuffer)
    throw new ViatomError2("input");
  if (input.length < min || input.length > max)
    throw new ViatomError2("capacity");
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
    throw new ViatomError2("input");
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
    throw new ViatomError2("input");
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
      if (failed) throw new ViatomError2("closed");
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
              throw new ViatomError2("format");
            const length = buffer[5] | buffer[6] << 8;
            if (length > limit) throw new ViatomError2("capacity");
            expected = length + 8;
            continue;
          }
          const raw = buffer.slice(0, used);
          if (viatomCrc8(raw.subarray(0, -1)) !== raw[raw.length - 1]) {
            if (family !== "oxy" && raw[1] === 255) raw.fill(0);
            throw new ViatomError2("format");
          }
          frames.push({
            family,
            sequence: family === "oxy" ? raw[3] | raw[4] << 8 : raw[4],
            status: family === "oxy" ? raw[1] : raw[3],
            command: family === "oxy" ? void 0 : raw[1],
            payload: raw.slice(7, -1),
            raw
          });
          if (frames.length > 64) throw new ViatomError2("capacity");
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
function decodeViatomInfo(family, input) {
  const raw = viatomBytes(input, 1, 8192);
  if (family === "oxy") {
    let text2;
    try {
      text2 = new TextDecoder("utf-8", { fatal: true }).decode(raw);
    } catch {
      throw new ViatomError2("format");
    }
    const a = text2.indexOf("{"), z = text2.lastIndexOf("}");
    if (a < 0 || z < a || !/^[\s\x00]*$/.test(text2.slice(0, a) + text2.slice(z + 1)))
      throw new ViatomError2("format");
    let json;
    try {
      json = JSON.parse(text2.slice(a, z + 1));
    } catch {
      throw new ViatomError2("format");
    }
    if (!json || typeof json !== "object" || Array.isArray(json))
      throw new ViatomError2("format");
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
          throw new ViatomError2("format");
        known[k] = v;
      }
    return { family, ...known, json, raw };
  }
  if (family !== "oxy2") throw new ViatomError2("format");
  return { family, ...readViatomInfo38(raw) };
}

// src/integrations/viatom/checkme/calendar.ts
var monthDays = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
function validCheckmeCalendar(value) {
  if (!value || !Number.isInteger(value.year) || value.year < 1 || value.year > 9999 || !Number.isInteger(value.month) || value.month < 1 || value.month > 12 || !Number.isInteger(value.day) || value.day < 1 || !Number.isInteger(value.hour) || value.hour < 0 || value.hour > 23 || !Number.isInteger(value.minute) || value.minute < 0 || value.minute > 59 || !Number.isInteger(value.second) || value.second < 0 || value.second > 59) return false;
  const leap = value.year % 4 === 0 && (value.year % 100 !== 0 || value.year % 400 === 0);
  return value.day <= (value.month === 2 && leap ? 29 : monthDays[value.month - 1]);
}
function checkmeCalendar(b) {
  const d = new DataView(b.buffer, b.byteOffset, b.byteLength), year = d.getUint16(0, true), month = b[2], day = b[3], hour = b[4], minute = b[5], second = b[6];
  const value = {
    year,
    month,
    day,
    hour,
    minute,
    second,
    valid: false
  };
  value.valid = validCheckmeCalendar(value);
  return value;
}

// src/integrations/viatom/checkme/recording-name.ts
import { ViatomError as ViatomError3 } from "../viatom-types.js";
var two = (n) => n < 10 ? `0${n}` : String(n);
function viatomCivilRecordingName(calendar) {
  if (!validCheckmeCalendar(calendar)) throw new ViatomError3("input");
  return `${calendar.year}${two(calendar.month)}${two(calendar.day)}${two(calendar.hour)}${two(calendar.minute)}${two(calendar.second)}`;
}

// src/integrations/viatom/ecg/diagnosis-flags.ts
function viatomEcgDiagnosisFlags(result, enabled) {
  const bit = (n) => enabled && !!(result & 1 << n);
  return {
    isFastHr: bit(0),
    isSlowHr: bit(1),
    isIrregular: bit(2),
    isPvcs: bit(3),
    isHeartPause: bit(4),
    isFibrillation: bit(5),
    isWideQrs: bit(6),
    isProlongedQtc: bit(7),
    isShortQtc: bit(8),
    isStElevation: bit(9),
    isStDepression: bit(10),
    unknownBits: enabled ? (result & ~2047) >>> 0 : 0
  };
}

// src/integrations/viatom/pulsebit/recording.ts
function policy(options) {
  if (!options || typeof options.model !== "string" || !Object.hasOwn(viatomPulsebitModels, options.model) || options.checksum !== "preserve")
    throw new ViatomError4("input");
  return {
    model: options.model,
    sdkModelId: viatomPulsebitModels[options.model].sdkModelId
  };
}
function size(input, max, min) {
  if (!(input instanceof Uint8Array) || typeof SharedArrayBuffer !== "undefined" && input.buffer instanceof SharedArrayBuffer)
    throw new ViatomError4("input");
  if (input.length < min) throw new ViatomError4("format");
  if (input.length > max) throw new ViatomError4("capacity");
}
function indexRecord(raw) {
  const calendar = checkmeCalendar(raw), d = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
  return {
    calendar,
    recordingName: calendar.valid ? viatomCivilRecordingName(calendar) : null,
    heartRate: d.getUint16(7, true),
    userSlot: raw[15],
    userSlotKnown: raw[15] <= 2,
    reserved: Uint8Array.from([...raw.subarray(9, 15), raw[16]]),
    raw
  };
}
function openViatomPulsebitIndex(input, options) {
  const p = policy(options);
  if (options.profile !== "pulsebit-sdk139-index17")
    throw new ViatomError4("input");
  const max = viatomBound(options.maxBytes ?? 4194304, 0, 67108864), limit = viatomBound(options.maxRecords ?? 1e5, 0, 1e6);
  size(input, max, 0);
  if (input.length % 17) throw new ViatomError4("format");
  const records = input.length / 17;
  if (records > limit) throw new ViatomError4("capacity");
  let bytes = viatomBytes(input, 0, max), cursor = 0;
  const metadata = {
    ...p,
    profile: "pulsebit-sdk139-index17",
    bytes: bytes.length,
    records,
    stride: 17,
    nativeListFile: "1dlc.dat",
    integrity: "unverified",
    clockBasis: "record-index"
  };
  const check = () => {
    if (!bytes) throw new ViatomError4("closed");
  };
  return {
    get closed() {
      return !bytes;
    },
    metadata() {
      check();
      return { ...metadata };
    },
    bytes() {
      check();
      return bytes.slice();
    },
    readBlock(count = 256) {
      check();
      const start = cursor, n = Math.min(viatomBound(count, 1, 4096), records - cursor);
      cursor += n;
      const raw = bytes.slice(start * 17, cursor * 17);
      return {
        start,
        count: n,
        done: cursor === records,
        records: Array.from(
          { length: n },
          (_, i) => indexRecord(raw.subarray(i * 17, (i + 1) * 17))
        ),
        raw
      };
    },
    close() {
      bytes = void 0;
    }
  };
}
function snapshotPulsebitRecordingOptions(options) {
  policy(options);
  if (options.profile !== "pulsebit-sdk139-ecg44")
    throw new ViatomError4("input");
  const waveform = options.waveform ?? "source", calibration = options.calibration ?? "native-counts";
  if (!["source", "sdk-linear-2x"].includes(waveform) || !["native-counts", "sdk-ratio"].includes(calibration))
    throw new ViatomError4("input");
  return {
    profile: options.profile,
    model: options.model,
    checksum: options.checksum,
    waveform,
    calibration,
    maxBytes: viatomBound(options.maxBytes ?? 4194304, 44, 67108864),
    maxSamples: viatomBound(options.maxSamples ?? 1e6, 0, 8e6),
    ...options.indexRow !== void 0 ? { indexRow: viatomBytes(options.indexRow, 17, 17) } : {}
  };
}
function openViatomPulsebitRecording(input, options) {
  const captured = snapshotPulsebitRecordingOptions(options), p = policy(captured), { waveform, calibration } = captured, max = captured.maxBytes, limit = captured.maxSamples;
  size(input, max, 44);
  const pre = new DataView(input.buffer, input.byteOffset, input.byteLength), hrBytes = pre.getUint16(0, true), waveBytes = pre.getUint32(2, true);
  if (hrBytes % 2 || waveBytes % 2 || input.length !== 44 + hrBytes + waveBytes)
    throw new ViatomError4("format");
  const words = waveBytes / 2, hrs = hrBytes / 2, samples = words * (waveform === "sdk-linear-2x" ? 2 : 1);
  if (words > limit || hrs > limit) throw new ViatomError4("capacity");
  let index = null;
  if (captured.indexRow !== void 0) {
    index = indexRecord(captured.indexRow);
  }
  let bytes = viatomBytes(input, 44, max), waveCursor = 0, hrCursor = 0;
  let d = new DataView(bytes.buffer);
  const result = d.getUint32(16, true), status = result === 0 ? "regular" : result === 4294967295 ? "poor-signal" : "flags", scale = calibration === "sdk-ratio" ? 4033 / 3145632 : null;
  const header = {
    ...p,
    profile: "pulsebit-sdk139-ecg44",
    bytes: bytes.length,
    header: bytes.slice(0, 44),
    reserved: bytes.slice(24, 44),
    heartRateBytes: hrBytes,
    waveBytes,
    heartRateSamples: hrs,
    sourceWords: words,
    samples,
    sdkRecordingSeconds: hrs,
    waveform,
    calibration,
    scaleMillivoltsPerCount: scale,
    sourceSampleRateHz: null,
    documentedSdkDisplayRateHz: 500,
    integrity: "unverified",
    index,
    indexAssociation: index ? "caller-supplied-unverified" : "absent",
    summary: {
      heartRate: d.getUint16(6, true),
      heartRateInvalid: d.getUint16(6, true) === 0,
      stRaw: d.getInt16(8, true),
      sdkStValue: Math.fround(d.getInt16(8, true) / 100),
      qrsRaw: d.getUint16(10, true),
      pvcsRaw: d.getUint16(12, true),
      qtcRaw: d.getUint16(14, true),
      qtRaw: d.getUint16(22, true),
      measureMode: bytes[20],
      filterMode: bytes[21],
      diagnosis: {
        raw: result,
        status,
        isRegular: status === "regular",
        isPoorSignal: status === "poor-signal",
        ...viatomEcgDiagnosisFlags(result, status === "flags")
      }
    }
  };
  const check = () => {
    if (!bytes) throw new ViatomError4("closed");
  };
  const sourceWord = (i) => d.getInt16(44 + hrBytes + i * 2, true);
  return {
    get closed() {
      return !bytes;
    },
    metadata() {
      check();
      return structuredClone(header);
    },
    bytes() {
      check();
      return bytes.slice();
    },
    close() {
      bytes = void 0;
      d = void 0;
    },
    readBlock(count = 256) {
      check();
      const start = waveCursor, n = Math.min(viatomBound(count, 1, 4096), samples - waveCursor), values = new Int16Array(n), provenance = new Uint8Array(n), sourceIndices = new Uint32Array(n), millivolts = scale === null ? null : new Float64Array(n);
      let first = words, last = -1;
      for (let j = 0; j < n; j++) {
        const i = start + j;
        let source = i;
        if (waveform === "source") values[j] = sourceWord(source);
        else if (i === samples - 1) {
          sourceIndices[j] = 4294967295;
          provenance[j] = 2;
          continue;
        } else if (i % 2 === 0) {
          source = i / 2;
          values[j] = sourceWord(source);
        } else {
          source = (i + 1) / 2;
          values[j] = Math.trunc(
            (sourceWord(source - 1) + sourceWord(source)) / 2
          );
          provenance[j] = 1;
          first = Math.min(first, source - 1);
        }
        sourceIndices[j] = source;
        first = Math.min(first, source);
        last = Math.max(last, source);
        if (millivolts) millivolts[j] = values[j] * scale;
      }
      waveCursor += n;
      const sourceStartWord = last < 0 ? words : first, raw = last < 0 ? new Uint8Array() : bytes.slice(
        44 + hrBytes + first * 2,
        44 + hrBytes + (last + 1) * 2
      );
      return {
        start,
        count: n,
        done: waveCursor === samples,
        data: {
          values,
          millivolts,
          provenance,
          sourceIndices,
          unit: "native-count",
          validity: "not-specified",
          startIndex: start,
          clockBasis: waveform === "source" ? "source-word-index" : "sdk-display-index",
          waveform,
          sourceSampleRateHz: null,
          documentedSdkDisplayRateHz: 500,
          scaleMillivoltsPerCount: scale,
          raw,
          sourceStartWord
        }
      };
    },
    readHeartRateBlock(count = 256) {
      check();
      const start = hrCursor, n = Math.min(viatomBound(count, 1, 4096), hrs - hrCursor), raw = bytes.slice(44 + start * 2, 44 + (start + n) * 2), view = new DataView(raw.buffer), values = new Uint16Array(n), invalid = null;
      for (let i = 0; i < n; i++) {
        values[i] = view.getUint16(i * 2, true);
      }
      hrCursor += n;
      return {
        start,
        count: n,
        done: hrCursor === hrs,
        data: {
          values,
          invalid,
          validity: "not-specified",
          unit: "bpm",
          startIndex: start,
          clockBasis: "heart-rate-record-index",
          sampleRateHz: null,
          raw
        }
      };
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

// src/integrations/viatom/pulsebit/acquire.ts
import { ViatomError as ViatomError9 } from "../viatom-types.js";

// src/integrations/viatom/checkme/acquire.ts
import { ViatomError as ViatomError7 } from "../viatom-types.js";

// src/integrations/viatom/files.ts
import {
  ViatomError as ViatomError5
} from "../viatom-types.js";
function encodeViatomFileName(family, name) {
  const limit = family === "oxy" ? 64 : family === "oxy2" ? 16 : 0;
  if (!limit || typeof name !== "string" || name.length < 1 || name.length > limit || !/^[A-Za-z0-9_.-]+$/.test(name) || name === "." || name === "..")
    throw new ViatomError5("input");
  const bytes = new TextEncoder().encode(name), out = new Uint8Array(family === "oxy" ? bytes.length + 1 : 20);
  out.set(bytes);
  return out;
}

// src/integrations/viatom/checkme/classic.ts
import {
  openCommandGatt
} from "../command-gatt.js";
import { ViatomError as ViatomError6, viatomGatt } from "../viatom-types.js";
import { viatomLinkOwners as owners } from "../viatom-ownership.js";
var keys = (profile) => profile === "checkme-pod-classic-v1" || profile === "checkme-pro-classic-v1" || profile === "pulsebit-classic-sdk139" ? ["SN", "Model", "SoftwareVer", "FileVer", "SPCPVer", "BranchCode"] : ["SN", "Model", "SoftwareVer", "FileVer", "SPCPVer"];
function text(input) {
  return typeof input === "string" && input.length > 0 && input.length <= 128 && /^[\x20-\x7e]+$/.test(input);
}
function snapshotCheckmeClassic(input, profile) {
  const pinKeys = keys(profile);
  if (!input || input.profile !== profile || ![
    "checkme-le-classic-v1",
    "checkme-pod-classic-v1",
    "checkme-pro-classic-v1",
    "pulsebit-classic-sdk139"
  ].includes(profile) || !text(input.expectedDeviceId) || !input.expectedInfo || pinKeys.some((k) => !text(input.expectedInfo[k])) || !["preserve", "echo-request"].includes(input.responseCounter) || input.sizeReplyBytes !== 4 || [input.device, input.openLink].filter(Boolean).length !== 1)
    throw new ViatomError6("input");
  return {
    ...input,
    expectedInfo: Object.fromEntries(
      pinKeys.map((k) => [k, input.expectedInfo[k]])
    ),
    source: createSource({ ...input.source, deviceId: input.expectedDeviceId })
  };
}
function calendarText(input) {
  if (!input || typeof input !== "object") throw new ViatomError6("input");
  const c = { ...input };
  for (const [n, min, max] of [
    [c.year, 1, 9999],
    [c.month, 1, 12],
    [c.day, 1, 31],
    [c.hour, 0, 23],
    [c.minute, 0, 59],
    [c.second, 0, 59]
  ])
    viatomBound(n, min, max);
  const d = /* @__PURE__ */ new Date(0);
  d.setUTCFullYear(c.year, c.month - 1, c.day);
  d.setUTCHours(c.hour, c.minute, c.second, 0);
  if (d.getUTCFullYear() !== c.year || d.getUTCMonth() !== c.month - 1 || d.getUTCDate() !== c.day)
    throw new ViatomError6("input");
  const pad = (n, width = 2) => String(n).padStart(width, "0");
  return {
    calendar: c,
    text: `${pad(c.year, 4)}-${pad(c.month)}-${pad(c.day)},${pad(c.hour)}:${pad(c.minute)}:${pad(c.second)}`
  };
}
function createClassicCheckme(input) {
  const pinKeys = keys(input.profile);
  const o = snapshotCheckmeClassic(input, input.profile), timeout = viatomBound(o.timeoutMs ?? 5e3, 1, 3e5), closeTimeout = viatomBound(o.closeTimeoutMs ?? 2e3, 1, 3e4), decoder = createViatomDecoder("oxy", o.maxPayloadBytes ?? 8192), life = new AbortController(), pending = /* @__PURE__ */ new Set();
  if (o.signal?.aborted) throw new ViatomError6("aborted");
  let link, owned = false, closed = false, busy = false, readyDone = false, closing, failure, info, infoResponse, fileState = "none", frames = 0, requests = 0, chunks = 0, downloads = 0, discardedPartialBytes = 0;
  let request;
  const normalize = (e) => e instanceof ViatomError6 ? e : new ViatomError6("transport");
  const check = () => {
    if (closed || life.signal.aborted)
      throw failure ?? new ViatomError6(o.signal?.aborted ? "aborted" : "closed");
  };
  function track(p) {
    pending.add(p);
    void p.finally(() => pending.delete(p)).catch(() => {
    });
    return p;
  }
  function fail(e) {
    failure ??= normalize(e);
    request?.reject(failure);
    void close();
  }
  async function bounded2(fn) {
    check();
    let timer, abort2;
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
            const e = new ViatomError6("deadline");
            fail(e);
            reject(e);
          }, timeout);
          abort2 = () => reject(
            failure ?? new ViatomError6(o.signal?.aborted ? "aborted" : "closed")
          );
          life.signal.addEventListener("abort", abort2, { once: true });
          if (life.signal.aborted) abort2();
        })
      ]);
    } finally {
      clearTimeout(timer);
      if (abort2) life.signal.removeEventListener("abort", abort2);
    }
  }
  function receive(bytes) {
    if (closed) return;
    const receivedTimeMs = Date.now();
    try {
      for (const f of decoder.push(bytes)) {
        frames++;
        const r = request;
        if (!r || o.responseCounter === "echo-request" && f.sequence !== r.counter)
          throw new ViatomError6("ownership");
        if (f.status !== 0) throw new ViatomError6("device", f.status);
        request = void 0;
        r.resolve({ ...f, receivedTimeMs });
      }
    } catch (e) {
      fail(e);
    }
  }
  async function exchange(command, body = new Uint8Array(0), counter = 0) {
    check();
    if (request || decoder.bufferedBytes) throw new ViatomError6("ownership");
    const bytes = encodeViatomRequest("oxy", command, counter, body);
    let resolve, reject;
    const reply = new Promise((a, b) => {
      resolve = a;
      reject = b;
    });
    void reply.catch(() => {
    });
    const slot = { counter, resolve, reject };
    request = slot;
    requests++;
    try {
      const frame = await bounded2(async () => {
        const limit = Math.min(20, link.maxWriteBytes);
        for (let p = 0; p < bytes.length; p += limit) {
          check();
          await track(link.write(bytes.slice(p, p + limit)));
        }
        return reply;
      });
      check();
      if (decoder.bufferedBytes) throw new ViatomError6("format");
      return frame;
    } finally {
      if (request === slot) request = void 0;
    }
  }
  function pin(frame) {
    const decoded = decodeViatomInfo("oxy", frame.payload);
    if (decoded.family !== "oxy") throw new ViatomError6("format");
    const json = decoded.json;
    for (const k of pinKeys)
      if (!text(json[k]) || json[k] !== o.expectedInfo[k])
        throw new ViatomError6("ownership");
    const extras = {};
    for (const k of [
      "HardwareVer",
      "Region",
      "LanguageVer",
      "CurLanguage",
      "Application"
    ])
      if (Object.hasOwn(json, k)) {
        if (typeof json[k] !== "string" || json[k].length > 1024)
          throw new ViatomError6("format");
        extras[k] = json[k];
      }
    info = {
      ...o.expectedInfo,
      ...extras,
      json: structuredClone(json),
      raw: frame.payload.slice()
    };
    infoResponse = structuredClone(frame);
    return structuredClone(info);
  }
  const abort = () => {
    failure ??= new ViatomError6("aborted");
    void close();
  };
  o.signal?.addEventListener("abort", abort, { once: true });
  const ready = (async () => {
    link = await bounded2(async () => {
      const candidate = await (o.openLink ? o.openLink(life.signal, fail) : openCommandGatt(
        {
          device: o.device,
          expectedDeviceId: o.expectedDeviceId,
          protocol: viatomGatt.oxy,
          Error: ViatomError6
        },
        life.signal,
        fail
      ));
      if (closed) {
        if (!owners.has(candidate)) await candidate.close();
        throw new ViatomError6("closed");
      }
      return candidate;
    });
    if (!link || link.closed || owners.has(link))
      throw new ViatomError6("ownership");
    owners.add(link);
    owned = true;
    if (link.id !== o.expectedDeviceId) throw new ViatomError6("ownership");
    viatomBound(link.maxWriteBytes, 1, 512);
    await bounded2(() => link.ready);
    await bounded2(() => link.subscribe(receive));
    pin(await exchange(20));
    check();
    readyDone = true;
  })().catch((e) => {
    fail(e);
    throw normalize(e);
  });
  void ready.catch(() => {
  });
  function close() {
    if (closing) return closing;
    closed = true;
    o.signal?.removeEventListener("abort", abort);
    request?.reject(failure ?? new ViatomError6("closed"));
    request = void 0;
    discardedPartialBytes = decoder.bufferedBytes;
    closing = new Promise((resolve) => {
      let done = false;
      const receipt = (forced, linkClosed) => ({
        forced,
        linkClosed,
        fileReadClosed: fileState === "none" ? null : fileState === "closed",
        nativeAcquisitionStopped: false
      });
      const finish = (forced, linkClosed) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve(receipt(forced, linkClosed));
      };
      const timer = setTimeout(() => {
        if (owned || !link) life.abort();
        finish(true, false);
      }, closeTimeout);
      void Promise.resolve().then(async () => {
        if (owned || !link) life.abort();
        let forced = false, linkClosed = false;
        if (owned && link) {
          try {
            const r = await link.close();
            forced = r.forced;
            linkClosed = !r.forced && link.closed;
          } catch {
            forced = true;
          }
        }
        await Promise.allSettled([...pending]);
        if (!done && owned && linkClosed) owners.delete(link);
        if (owned && !linkClosed) forced = true;
        finish(forced, linkClosed);
      }).catch(() => finish(true, false));
    });
    return closing;
  }
  async function operation(fn, signal) {
    check();
    if (busy) throw new ViatomError6("busy");
    busy = true;
    const cancelled = () => fail(new ViatomError6("aborted"));
    signal?.addEventListener("abort", cancelled, { once: true });
    try {
      if (signal?.aborted) cancelled();
      await ready;
      check();
      return await fn();
    } catch (e) {
      failure ??= normalize(e);
      void close();
      throw failure;
    } finally {
      signal?.removeEventListener("abort", cancelled);
      busy = false;
    }
  }
  function readFile(name, input2 = {}) {
    const body = encodeViatomFileName("oxy", name), p = { ...input2 }, max = viatomBound(p.maxBytes ?? 4194304, 0, 67108864), maxChunks = viatomBound(p.maxChunks ?? 8192, 1, 65536), duration = viatomBound(p.timeoutMs ?? 12e4, 1, 36e5);
    if (p.onChunk !== void 0 && typeof p.onChunk !== "function")
      throw new ViatomError6("input");
    return operation(async () => {
      const timer = setTimeout(
        () => fail(new ViatomError6("deadline")),
        duration
      );
      let end;
      try {
        fileState = "possibly-open";
        const start = await exchange(3, body);
        if (start.payload.length !== 4) throw new ViatomError6("format");
        const size2 = new DataView(
          start.payload.buffer,
          start.payload.byteOffset,
          4
        ).getUint32(0, true);
        if (size2 > max) throw new ViatomError6("capacity");
        const bytes = new Uint8Array(size2);
        let offset = 0, index = 0;
        while (offset < size2) {
          if (index >= maxChunks) throw new ViatomError6("capacity");
          const raw = await exchange(4, void 0, index), n = raw.payload.length;
          if (!n || n > size2 - offset) throw new ViatomError6("format");
          bytes.set(raw.payload, offset);
          if (p.onChunk)
            await bounded2(
              () => p.onChunk({
                source: structuredClone(o.source),
                name,
                offset,
                total: size2,
                index,
                requestCounter: index,
                done: offset + n === size2,
                raw: structuredClone(raw)
              })
            );
          offset += n;
          index++;
          chunks++;
        }
        end = await exchange(5);
        fileState = "closed";
        downloads++;
        return {
          source: structuredClone(o.source),
          name,
          bytes,
          declaredBytes: size2,
          chunks: index,
          start,
          end,
          complete: true,
          integrity: "unverified"
        };
      } finally {
        try {
          if (!end && !closed && !request && !decoder.bufferedBytes) {
            await exchange(5);
            fileState = "closed";
          }
        } finally {
          clearTimeout(timer);
        }
      }
    }, p.signal);
  }
  const tools = {
    ready,
    get closed() {
      return closed;
    },
    getInfo: () => operation(async () => pin(await exchange(20))),
    readFile,
    syncTime(input2) {
      const c = calendarText(input2);
      return operation(async () => {
        const response = await exchange(
          22,
          new TextEncoder().encode(JSON.stringify({ SetTIME: c.text }))
        );
        return { ...c, response, acknowledgement: "status-zero" };
      });
    },
    metadata() {
      if (!readyDone) throw new ViatomError6("closed");
      return structuredClone({
        profile: o.profile,
        deviceId: o.expectedDeviceId,
        source: o.source,
        info,
        infoResponse,
        responseCounter: o.responseCounter,
        sizeReplyBytes: 4,
        startup: "info-only",
        fileState
      });
    },
    stats: () => ({
      frames,
      requests,
      chunks,
      downloads,
      discardedPartialBytes
    }),
    close
  };
  return {
    tools,
    poll: () => {
      if (o.profile !== "checkme-pod-classic-v1")
        throw new ViatomError6("unsupported");
      return operation(() => exchange(32));
    }
  };
}

// src/integrations/viatom/checkme/acquire.ts
function prepareClassicAcquisition(input, maxBytes, name, profile) {
  if (!input || (input.native !== void 0 ? !input.native || input.open !== void 0 : typeof input.open !== "function"))
    throw new ViatomError7("input");
  if (input.native) encodeViatomFileName("oxy", name);
  const source = createSource({
    ...input.source,
    ...input.native ? { deviceId: input.native.expectedDeviceId } : {}
  }), native = input.native ? snapshotCheckmeClassic({ ...input.native, source }, profile) : void 0, open = input.open, download = input.native?.download ? { ...input.native.download } : {};
  return {
    source,
    async open(signal) {
      if (signal.aborted) throw new ViatomError7("aborted");
      if (!native) {
        const bytes2 = await open(signal);
        if (signal.aborted) throw new ViatomError7("aborted");
        return { bytes: bytes2, receipt: null };
      }
      const client = createClassicCheckme({ ...native, signal }).tools;
      let file, metadata, error, failed = false, close;
      try {
        await client.ready;
        file = await client.readFile(name, {
          ...download,
          maxBytes: Math.min(download.maxBytes ?? 4194304, maxBytes ?? 4194304),
          signal
        });
        metadata = client.metadata();
      } catch (e) {
        failed = true;
        error = e;
      } finally {
        close = await client.close();
      }
      if (failed) throw error;
      if (close.forced || !close.linkClosed || close.fileReadClosed !== true || signal.aborted)
        throw new ViatomError7(signal.aborted ? "aborted" : "transport");
      const { bytes, ...receipt } = file;
      return {
        bytes,
        receipt: { metadata, download: receipt, close }
      };
    }
  };
}

// src/integrations/viatom/pulsebit/native.ts
import { ViatomError as ViatomError8, viatomGatt as viatomGatt2 } from "../viatom-types.js";
var viatomPulsebitGatt = viatomGatt2.oxy;
function snapshotPulsebitNative(input) {
  if (!input || typeof input.model !== "string" || !Object.hasOwn(viatomPulsebitModels, input.model) || ["family", "fileAccess", "hid", "expectedInfoPayload"].some(
    (k) => Object.hasOwn(input, k)
  ))
    throw new ViatomError8("input");
  return {
    ...input,
    ...snapshotCheckmeClassic(input, "pulsebit-classic-sdk139")
  };
}
function pulsebitNativeMetadata(model, metadata) {
  return {
    ...metadata,
    profile: "pulsebit-classic-sdk139",
    model,
    sdkModelId: viatomPulsebitModels[model].sdkModelId,
    info: metadata.info,
    identity: "selected-link-and-pinned-native-info"
  };
}
function createViatomPulsebit(input) {
  const o = snapshotPulsebitNative(input), { tools } = createClassicCheckme(o);
  return Object.freeze({
    ...tools,
    get closed() {
      return tools.closed;
    },
    metadata: () => pulsebitNativeMetadata(o.model, tools.metadata()),
    getInfo: async () => await tools.getInfo(),
    async listFiles(input2 = {}) {
      const p = { ...input2 }, maxRecords = viatomBound(p.maxRecords ?? 4096, 0, 1e5), maxBytes = Math.min(
        viatomBound(p.maxBytes ?? 4194304, 0, 67108864),
        maxRecords * 17
      );
      const file = await tools.readFile("1dlc.dat", { ...p, maxBytes }), reader = openViatomPulsebitIndex(file.bytes, {
        profile: "pulsebit-sdk139-index17",
        model: o.model,
        checksum: "preserve",
        maxRecords,
        maxBytes
      });
      try {
        const files = [];
        for (; ; ) {
          const block = reader.readBlock(256);
          files.push(...block.records);
          if (block.done) break;
        }
        return { ...file, metadata: reader.metadata(), files };
      } finally {
        reader.close();
      }
    },
    async readRecording(name, input2 = {}) {
      const p = { ...input2 }, recording = snapshotPulsebitRecordingOptions({
        ...p.recording,
        profile: "pulsebit-sdk139-ecg44",
        model: o.model,
        checksum: p.recording?.checksum ?? "preserve",
        maxBytes: p.recording?.maxBytes ?? p.maxBytes
      }), max = recording.maxBytes;
      const file = await tools.readFile(name, {
        ...p,
        maxBytes: Math.min(p.maxBytes ?? max, max)
      }), reader = openViatomPulsebitRecording(file.bytes, recording);
      try {
        return { ...file, metadata: reader.metadata() };
      } finally {
        reader.close();
      }
    }
  });
}

// src/integrations/viatom/pulsebit/acquire.ts
function preparePulsebitAcquisition(input, model, maxBytes) {
  if (!input || [
    input.bytes !== void 0,
    input.open !== void 0,
    input.native !== void 0
  ].filter(Boolean).length !== 1)
    throw new ViatomError9("input");
  if (input.native) {
    if (input.native.model !== model) throw new ViatomError9("input");
    const native = snapshotPulsebitNative({
      ...input.native,
      source: input.source
    }), acquire = prepareClassicAcquisition(
      {
        source: native.source,
        native: { ...native, download: input.native.download }
      },
      maxBytes,
      input.native.fileName,
      "pulsebit-classic-sdk139"
    );
    return {
      source: acquire.source,
      async open(signal) {
        const result = await acquire.open(signal);
        return {
          ...result,
          receipt: result.receipt ? {
            ...result.receipt,
            metadata: pulsebitNativeMetadata(
              model,
              result.receipt.metadata
            )
          } : null
        };
      }
    };
  }
  const source = createSource(input.source), body = input.bytes !== void 0 ? viatomBytes(input.bytes, 44, maxBytes) : void 0, open = input.open;
  if (body === void 0 && typeof open !== "function")
    throw new ViatomError9("input");
  return {
    source,
    async open(signal) {
      if (signal.aborted) throw new ViatomError9("aborted");
      const bytes = body ?? await open(signal);
      if (signal.aborted) throw new ViatomError9("aborted");
      return { bytes, receipt: null };
    }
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

// src/integrations/viatom/pulsebit/device.ts
import { ViatomError as ViatomError10 } from "../viatom-types.js";
function viatomPulsebitRecordingDevice(mapping, input) {
  if (!mapping || !Object.keys(mapping).length || Object.entries(mapping).some(
    ([k, v]) => !["ecg", "heartRate", "profile"].includes(k) || v !== true
  ) || !input || ["device", "openLink", "family"].some((k) => Object.hasOwn(input, k)))
    throw new ViatomError10("input");
  const options = snapshotPulsebitRecordingOptions(input), batch = viatomBound(input.batchSamples ?? 256, 1, 4096), acquire = preparePulsebitAcquisition(
    input,
    options.model,
    options.maxBytes
  ), source = acquire.source;
  const routes = Object.fromEntries(
    Object.keys(mapping).map((k) => [
      k,
      {
        readerKey: k,
        read: async (c) => k === "profile" ? {
          kind: "pulsebit-recording-profile",
          source,
          metadata: c.metadata()
        } : c.read(k),
        select: (r) => k === "profile" ? r.metadata : r.kind === "pulsebit-ecg" && k === "ecg" && r.block.count ? r.block.data : r.kind === "pulsebit-heart-rate" && k === "heartRate" && r.block.count ? r.block.data : void 0
      }
    ])
  );
  return pullDevice({
    id: "viatom:pulsebit-recording",
    transport: source.transport,
    routes,
    connect: async (_input, signal) => {
      const { bytes: data, receipt } = await acquire.open(signal);
      if (signal.aborted) throw new ViatomError10("aborted");
      const r = openViatomPulsebitRecording(data, options);
      return {
        get closed() {
          return r.closed;
        },
        metadata: () => r.metadata(),
        acquisition: () => receipt ? structuredClone(receipt) : null,
        bytes: () => r.bytes(),
        readBlock: (n) => r.readBlock(n),
        readHeartRateBlock: (n) => r.readHeartRateBlock(n),
        close: () => r.close(),
        read: async (metric) => {
          if (metric !== "ecg" && metric !== "heartRate")
            throw new ViatomError10("input");
          return metric === "ecg" ? {
            kind: "pulsebit-ecg",
            source,
            metadata: r.metadata(),
            block: r.readBlock(batch)
          } : {
            kind: "pulsebit-heart-rate",
            source,
            metadata: r.metadata(),
            block: r.readHeartRateBlock(batch)
          };
        }
      };
    },
    isDone: (r) => r.kind !== "pulsebit-recording-profile" && r.block.done
  });
}
export {
  createViatomPulsebit,
  openViatomPulsebitIndex,
  openViatomPulsebitRecording,
  viatomPulsebitGatt,
  viatomPulsebitModels,
  viatomPulsebitRecordingDevice
};
