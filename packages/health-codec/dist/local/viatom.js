// src/local/viatom.ts
export * from "./viatom-types.js";

// src/integrations/viatom/info38.ts
import { ViatomError } from "./viatom-types.js";
function readViatomInfo38(raw, serialPolicy = "ascii") {
  if (raw.length < 38) throw new ViatomError("format");
  const sn = serialPolicy === "ascii" ? raw[37] : Math.min(raw[37], 18);
  if (sn > 18 || 38 + sn > raw.length) throw new ViatomError("format");
  const serialBytes = raw.slice(38, 38 + sn);
  if (serialPolicy === "ascii" && serialBytes.some((b) => b < 32 || b > 126))
    throw new ViatomError("format");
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
  ViatomError as ViatomError2
} from "./viatom-types.js";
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
var word = (b, o) => b[o] | b[o + 1] << 8;
var dword = (b, o) => new DataView(b.buffer, b.byteOffset, b.byteLength).getUint32(o, true);
var badSpo2 = (n) => n === 0 || n === 127 || n === 255;
var badPulse = (n) => n === 0 || n === 255 || n === 511 || n === 65535;
function wave(bytes, start, withOffset) {
  const header = withOffset ? 6 : 2;
  if (bytes.length < start + header) throw new ViatomError2("format");
  const n = word(bytes, start + (withOffset ? 4 : 0));
  if (bytes.length !== start + header + n) throw new ViatomError2("format");
  const values = bytes.slice(start + header), marker = Uint8Array.from(values, (v) => v === 156 || v === 246 ? 1 : 0);
  return {
    values,
    marker,
    sourceOffset: withOffset ? dword(bytes, start) : void 0,
    unit: "native-count",
    sampleRateHz: null,
    raw: bytes.slice(start)
  };
}
function decodeViatomLive(family, command, input) {
  const raw = viatomBytes(input), d = raw;
  if (family === "oxy2") {
    if (command !== 4) throw new ViatomError2("unsupported");
    if (d.length < 20) throw new ViatomError2("format");
    return {
      family,
      command,
      spo2: d[6],
      pulseRate: word(d, 8),
      piRaw: d[7],
      spo2Invalid: badSpo2(d[6]),
      pulseInvalid: badPulse(word(d, 8)),
      piScale: 10,
      batteryState: d[12],
      batteryPercent: d[13],
      motion: d[11],
      sensor: d[5],
      runStatus: d[4],
      flags: d[10],
      reportedDuration: dword(d, 0),
      wave: d.length === 20 ? void 0 : wave(d, 20, true),
      raw
    };
  }
  if (family !== "oxy" || ![23, 27].includes(command))
    throw new ViatomError2("unsupported");
  if (d.length < 12) throw new ViatomError2("format");
  const pr = word(d, 1);
  if (command === 23)
    return {
      family,
      command,
      spo2: d[0],
      pulseRate: pr,
      spo2Invalid: badSpo2(d[0]),
      pulseInvalid: badPulse(pr),
      piRaw: d[10],
      piScale: 10,
      steps: dword(d, 3),
      batteryPercent: d[7],
      batteryState: d[8],
      motion: d[9],
      leadOn: !!(d[11] & 1),
      flags: d[11],
      raw
    };
  return {
    family,
    command,
    spo2: d[0],
    pulseRate: pr,
    spo2Invalid: badSpo2(d[0]),
    pulseInvalid: badPulse(pr),
    piRaw: d[5],
    piScale: 10,
    batteryPercent: d[3],
    batteryState: d[4],
    runStatus: d[6],
    wave: wave(d, 10, false),
    raw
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
function decodeViatomConfig(input) {
  const raw = viatomBytes(input, 40, 8192);
  return {
    switches: raw[0],
    spo2Threshold: raw[1],
    pulseLow: raw[2],
    pulseHigh: raw[3],
    motor: raw[4],
    buzzer: raw[5],
    displayMode: raw[6],
    brightness: raw[7],
    storageInterval: raw[8],
    utcOffsetTenthsRaw: raw[9],
    raw
  };
}
function decodeViatomBattery(input) {
  const raw = viatomBytes(input, 4, 8192);
  return { state: raw[0], percent: raw[1], millivolts: word(raw, 2), raw };
}

// src/integrations/viatom/recording.ts
import {
  ViatomError as ViatomError3
} from "./viatom-types.js";
function openViatomRecording(input, options) {
  const o = { ...options }, max = viatomBound(o.maxBytes ?? 4194304, 40, 67108864), maxSamples = viatomBound(o.maxSamples ?? 1e6, 1, 8e6);
  if (!["oxy", "oxy2"].includes(o.family) || o.checksum !== void 0 && !["require", "preserve"].includes(o.checksum))
    throw new ViatomError3("input");
  const bytes = viatomBytes(input, 40, max), d = new DataView(bytes.buffer), u16 = (p) => d.getUint16(p, true), u32 = (p) => d.getUint32(p, true);
  let header, start, stride, count;
  if (o.family === "oxy") {
    if (![3, 5].includes(bytes[0]) || bytes[1] !== 0)
      throw new ViatomError3("unsupported");
    if ((bytes.length - 40) % 5 !== 0) throw new ViatomError3("format");
    start = 40;
    stride = 5;
    count = (bytes.length - 40) / 5;
    const year = u16(2), month = bytes[4], day = bytes[5], hour = bytes[6], minute = bytes[7], second = bytes[8], duration = u16(13), date = /* @__PURE__ */ new Date(0);
    date.setUTCFullYear(year, month - 1, day);
    date.setUTCHours(hour, minute, second, 0);
    if (year < 1970 || year > 9999 || date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day || hour > 23 || minute > 59 || second > 59)
      throw new ViatomError3("format");
    const summary = {
      asleepSeconds: u16(15),
      averageSpo2: bytes[17],
      minimumSpo2: bytes[18],
      drops3: bytes[19],
      drops4: bytes[20],
      percentBelow90: bytes[21],
      secondsBelow90: u16(22),
      dipsBelow90: bytes[24],
      oxygenScoreRaw: bytes[25],
      steps: u32(26)
    };
    header = {
      family: "oxy",
      version: bytes[0],
      mode: bytes[1],
      samples: count,
      stride,
      header: bytes.slice(0, 40),
      summary,
      declaredBytes: u32(9),
      integrity: "not-provided",
      timing: {
        kind: "device-calendar",
        year,
        month,
        day,
        hour,
        minute,
        second,
        durationSeconds: duration,
        nominalInterval: count ? {
          numerator: duration,
          denominator: count,
          source: "duration/count"
        } : null
      }
    };
  } else {
    if (bytes.length < 58 || bytes[0] !== 1 || bytes[1] !== 3 || bytes.subarray(2, 8).some((b) => b !== 0))
      throw new ViatomError3("unsupported");
    const t = bytes.length - 48;
    if (u32(t + 4) !== 3663336008) throw new ViatomError3("format");
    const channel = bytes[t + 17], width = bytes[t + 18];
    if (channel > 1 || width !== (channel === 0 ? 2 : 3))
      throw new ViatomError3("unsupported");
    start = 10;
    stride = width;
    if ((t - start) % stride !== 0) throw new ViatomError3("format");
    count = (t - start) / stride;
    if (u32(t + 12) !== count || bytes[t + 16] === 0)
      throw new ViatomError3("format");
    let sum = 0;
    for (let i = 0; i < t; i++) sum = sum + bytes[i] >>> 0;
    const verified = sum === u32(t);
    if (!verified && o.checksum !== "preserve") throw new ViatomError3("format");
    header = {
      family: "oxy2",
      version: bytes[0],
      samples: count,
      stride,
      header: bytes.slice(0, 10),
      trailer: bytes.slice(t),
      headerTag: u16(8),
      declaredCount: u32(t + 12),
      integrity: verified ? "sum32-verified" : "sum32-mismatch",
      timing: {
        kind: "device-wall-word",
        word8: u32(t + 8),
        intervalSeconds: bytes[t + 16],
        interpretation: "source-profile-not-utc"
      },
      summary: {
        asleepSeconds: u16(t + 32),
        averageSpo2: bytes[t + 34],
        minimumSpo2: bytes[t + 35],
        drops3: bytes[t + 36],
        drops4: bytes[t + 37],
        percentBelow90: bytes[t + 38],
        secondsBelow90: u16(t + 39),
        dipsBelow90: bytes[t + 41],
        oxygenScoreRaw: bytes[t + 42],
        steps: u32(t + 43),
        averagePulse: bytes[t + 47]
      }
    };
  }
  if (count > maxSamples) throw new ViatomError3("capacity");
  return Object.freeze({
    metadata: () => structuredClone(header),
    bytes: () => new Uint8Array(bytes),
    readBlock(from, n) {
      viatomBound(from, 0, count);
      viatomBound(n, 0, Math.min(count - from, 4096));
      const spo2 = new Uint8Array(n), pulseRate = new Uint16Array(n), flags = new Uint8Array(n), motion = o.family === "oxy2" && stride === 2 ? null : new Uint8Array(n), spo2Invalid = new Uint8Array(n), pulseInvalid = new Uint8Array(n), sampleIndices = new Uint32Array(n);
      for (let i = 0; i < n; i++) {
        const p = start + (from + i) * stride, s = bytes[p], r = stride === 5 ? u16(p + 1) : bytes[p + 1];
        spo2[i] = s;
        pulseRate[i] = r;
        sampleIndices[i] = from + i;
        spo2Invalid[i] = s === 0 || s === 127 || s === 255 ? 1 : 0;
        pulseInvalid[i] = r === 0 || r === 255 || r === 511 || r === 65535 ? 1 : 0;
        flags[i] = stride === 5 ? bytes[p + 4] : stride === 3 ? bytes[p + 2] : 0;
        if (motion) motion[i] = stride === 5 ? bytes[p + 3] : flags[i] & 63;
      }
      return {
        start: from,
        count: n,
        sampleIndices,
        spo2,
        pulseRate,
        flags,
        motion,
        spo2Invalid,
        pulseInvalid,
        raw: bytes.slice(start + from * stride, start + (from + n) * stride),
        done: from + n === count
      };
    }
  });
}

// src/integrations/viatom/cipher-owner.ts
import {
  ViatomError as ViatomError4
} from "./viatom-types.js";
import { viatomCipherOwners as owners } from "./viatom-ownership.js";
function createViatomCipherOwner(context) {
  let provider, receipt = null, stopped = false, opening = false, closing;
  let tail = Promise.resolve();
  const pending = /* @__PURE__ */ new Set();
  function run(method, bytes) {
    if (stopped) return Promise.reject(new ViatomError4("closed"));
    const work = tail.then(() => {
      if (stopped || context.signal.aborted || !provider || provider.closed)
        throw new ViatomError4("closed");
      return provider[method](bytes);
    });
    tail = work.then(
      () => {
      },
      () => {
      }
    );
    pending.add(work);
    void work.finally(() => pending.delete(work)).catch(() => {
    });
    return work;
  }
  function close() {
    stopped = true;
    if (!provider) return Promise.resolve();
    const candidate = provider;
    return closing ??= Promise.resolve().then(() => candidate.close()).then(
      async () => {
        await Promise.allSettled([...pending]);
        receipt = true;
        owners.delete(candidate);
        provider = void 0;
      },
      () => {
        receipt = false;
      }
    );
  }
  return {
    get provider() {
      return provider;
    },
    get closedReceipt() {
      return receipt;
    },
    close,
    encrypt: (bytes) => run("encrypt", bytes),
    decrypt: (bytes) => run("decrypt", bytes),
    async open(material, factory) {
      if (opening || provider || stopped || context.signal.aborted) {
        material.fill(0);
        throw new ViatomError4("closed");
      }
      opening = true;
      receipt = false;
      let candidate;
      try {
        candidate = await factory(material, context);
      } finally {
        material.fill(0);
      }
      if (!candidate || typeof candidate !== "object")
        throw new ViatomError4("input");
      if (owners.has(candidate) || candidate.closed)
        throw new ViatomError4("ownership");
      owners.add(candidate);
      provider = candidate;
      if (candidate.algorithm !== "aes-128-ecb-pkcs7" || typeof candidate.encrypt !== "function" || typeof candidate.decrypt !== "function" || typeof candidate.close !== "function")
        throw new ViatomError4("input");
      if (stopped || context.signal.aborted) {
        await close();
        throw new ViatomError4("closed");
      }
    }
  };
}

// src/integrations/viatom/binary-identity.ts
import { ViatomError as ViatomError5 } from "./viatom-types.js";
function snapshotViatomBinaryIdentity(input, family) {
  if (input === void 0) return;
  if (family !== "oxy2") throw new ViatomError5("input");
  const raw = viatomBytes(input, 38, 8192), known = decodeViatomInfo("oxy2", raw);
  if (known.family !== "oxy2" || !known.serialBytes.length)
    throw new ViatomError5("input");
  return raw;
}
function pinViatomBinaryInfo(info, payload) {
  if (!payload) return;
  const known = decodeViatomInfo("oxy2", payload);
  if (info.family !== "oxy2" || known.family !== "oxy2")
    throw new ViatomError5("ownership");
  const equal = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
  if (info.hardware !== known.hardware || !equal(info.firmware, known.firmware) || !equal(info.bootloader, known.bootloader) || !equal(info.branchBytes, known.branchBytes) || info.fileVersion !== known.fileVersion || info.deviceType !== known.deviceType || !equal(info.protocolBytes, known.protocolBytes) || !equal(info.serialBytes, known.serialBytes))
    throw new ViatomError5("ownership");
}

// src/integrations/viatom/oxy-models/raw-ppg.ts
import { ViatomError as ViatomError6 } from "./viatom-types.js";
function decodeViatomRawPpg(input) {
  const raw = viatomBytes(input), base = {
    profile: "oxy-raw-ppg-sdk139",
    command: 28,
    raw
  };
  if (raw.length <= 10) return { ...base, kind: "acknowledgement" };
  return {
    ...base,
    kind: "samples",
    ...readViatomOpticalRows(raw),
    unit: "native-count",
    nominalSampleRateHz: 150,
    cadenceVerified: false,
    continuity: "not-established"
  };
}
function readViatomOpticalRows(raw) {
  if (raw.length < 2) throw new ViatomError6("format");
  const view = new DataView(raw.buffer, raw.byteOffset, raw.byteLength), count = view.getUint16(0, true);
  if (raw.length !== 2 + count * 9) throw new ViatomError6("format");
  const infrared = new Uint32Array(count), red = new Uint32Array(count), infraredSdkSigned = new Int32Array(infrared.buffer), redSdkSigned = new Int32Array(red.buffer), motion = new Uint8Array(count);
  for (let i = 0, p = 2; i < count; i++, p += 9) {
    infrared[i] = view.getUint32(p, true);
    red[i] = view.getUint32(p + 4, true);
    motion[i] = raw[p + 8];
  }
  return { count, infrared, red, infraredSdkSigned, redSdkSigned, motion };
}

// src/integrations/viatom/oxy2-models/raw-ppg.ts
function decodeViatomOxy2Ppg(input) {
  const raw = viatomBytes(input);
  return {
    kind: "samples",
    profile: "oxy2-raw-ppg-sdk139",
    command: 5,
    ...readViatomOpticalRows(raw),
    unit: "native-count",
    nominalSampleRateHz: null,
    cadenceVerified: false,
    continuity: "not-established",
    raw
  };
}

// src/integrations/viatom/identity.ts
import {
  ViatomError as ViatomError7
} from "./viatom-types.js";
function snapshotViatomIdentity(value, family) {
  if (value === void 0) return;
  const valid = (v) => typeof v === "string" ? v.length > 0 && v.length <= 256 : typeof v === "number" && Number.isFinite(v);
  if (family !== "oxy" || !value || typeof value !== "object" || Array.isArray(value) || !["SN", "SoftwareVer", "HardwareVer"].every(
    (k) => Object.hasOwn(value, k)
  ) || Object.keys(value).some(
    (k) => !["SN", "SoftwareVer", "HardwareVer", "BranchCode", "Model"].includes(
      k
    )
  ) || ![value.SN, value.SoftwareVer, value.HardwareVer].every(valid) || [value.BranchCode, value.Model].some((v) => v !== void 0 && !valid(v)))
    throw new ViatomError7("input");
  return { ...value };
}
function pinViatomInfo(info, serial, pins) {
  if (serial !== void 0 && String(info.family === "oxy" ? info.SN : info.serial) !== String(serial))
    throw new ViatomError7("ownership");
  if (!pins) return;
  if (info.family !== "oxy") throw new ViatomError7("ownership");
  for (const key of [
    "SN",
    "SoftwareVer",
    "HardwareVer",
    "BranchCode",
    "Model"
  ])
    if (pins[key] !== void 0 && info[key] !== pins[key])
      throw new ViatomError7("ownership");
}

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/viatom/client.ts
import { viatomLinkOwners as owners2 } from "./viatom-ownership.js";
import {
  openCommandGatt
} from "./command-gatt.js";
import {
  ViatomError as ViatomError11,
  viatomGatt
} from "./viatom-types.js";

// src/integrations/viatom/hid.ts
import {
  openHidPort,
  BytePortError
} from "./ports.js";
import {
  ViatomError as ViatomError8,
  viatomHid
} from "./viatom-types.js";
function decodeViatomHidReport(input, reportId = 0) {
  if (reportId !== 0) throw new ViatomError8("unsupported");
  if (input?.length !== 64) throw new ViatomError8("format");
  const raw = viatomBytes(input, 64, 64), n = raw[0];
  if (n < 1 || n > 63 || raw.subarray(n + 1).some((b) => b !== 0))
    throw new ViatomError8("format");
  return { raw, bytes: raw.slice(1, n + 1) };
}
function encodeViatomHidReport(input) {
  const bytes = viatomBytes(input, 1, 63), raw = new Uint8Array(64);
  raw[0] = bytes.length;
  raw.set(bytes, 1);
  return raw;
}
function validateViatomHid(s, id) {
  const d = s?.device;
  if (!d || s.id !== id || typeof s.id !== "string" || !s.id.length || s.id.length > 256)
    throw new ViatomError8("ownership");
  if (d.vendorId !== viatomHid.vendorId || d.productId !== viatomHid.productId)
    throw new ViatomError8("unsupported");
  if (typeof d.open !== "function" || typeof d.close !== "function" || typeof d.sendReport !== "function" || typeof d.addEventListener !== "function" || typeof d.removeEventListener !== "function")
    throw new ViatomError8("input");
  if (d.collections !== void 0) {
    let count = 0, input = false, output = false;
    const visit = (nodes, depth) => {
      if (!Array.isArray(nodes) || depth > 8 || nodes.length > 64)
        throw new ViatomError8("capacity");
      for (const c of nodes) {
        if (!c || ++count > 64) throw new ViatomError8("capacity");
        for (const direction of ["inputReports", "outputReports"]) {
          const reports = c[direction] ?? [];
          if (!Array.isArray(reports) || reports.length > 64)
            throw new ViatomError8("capacity");
          for (const r of reports) {
            if (!r || r.reportId !== 0 || !Array.isArray(r.items) || r.items.length > 128)
              throw new ViatomError8("unsupported");
            let bits = 0;
            for (const item of r.items) {
              if (!item) throw new ViatomError8("input");
              bits += viatomBound(item.reportSize, 1, 65535) * viatomBound(item.reportCount, 1, 65535);
            }
            if (bits !== 512) throw new ViatomError8("unsupported");
            if (direction === "inputReports") input = true;
            else output = true;
          }
        }
        if (c.children) visit(c.children, depth + 1);
      }
    };
    visit(d.collections, 0);
    if (!input || !output) throw new ViatomError8("unsupported");
  }
  return { kind: "hid", deviceId: id, ...viatomHid };
}
function openViatomHidLink(selection, expectedDeviceId, options = {}) {
  const s = { ...selection }, o = { ...options }, identity = validateViatomHid(s, expectedDeviceId), timeout = viatomBound(o.timeoutMs ?? 5e3, 1, 3e5), closeTimeout = viatomBound(o.closeTimeoutMs ?? 2e3, 1, 3e4), queue = viatomBound(s.maxQueuedReports ?? 64, 1, 4096);
  if (s.onReport !== void 0 && typeof s.onReport !== "function")
    throw new ViatomError8("input");
  if (o.signal?.aborted) throw new ViatomError8("aborted");
  const life = new AbortController();
  let closed = false, subscribed = false, writing = false, closing, receive;
  let reason, receivedReports = 0, writtenReports = 0, receivedBytes = 0, writtenBytes = 0;
  const normalize = (e) => e instanceof ViatomError8 ? e : e instanceof BytePortError ? new ViatomError8(e.code) : new ViatomError8("transport");
  let port;
  try {
    port = openHidPort(s.device, {
      signal: life.signal,
      timeoutMs: timeout,
      closeTimeoutMs: closeTimeout,
      maxQueuedReports: queue,
      maxQueuedBytes: queue * 64,
      maxPacketBytes: 64,
      readTimeoutMs: null,
      onError: (failure) => fault(failure)
    });
  } catch (e) {
    throw normalize(e);
  }
  const events = s.events ?? (typeof navigator === "undefined" ? void 0 : navigator.hid);
  const abort = () => {
    reason ??= new ViatomError8("aborted");
    void close();
  };
  const lost = (event) => {
    if (event.device === s.device)
      fault(new ViatomError8("closed"));
  };
  function check() {
    if (closed || port.closed)
      throw reason ?? (port.error ? normalize(port.error) : new ViatomError8("closed"));
  }
  function fault(e) {
    if (closed) return;
    reason ??= normalize(e);
    try {
      o.onError?.(reason);
    } catch {
    }
    void close();
  }
  const calls = /* @__PURE__ */ new Set();
  async function bounded2(fn) {
    check();
    return new Promise((resolve, reject) => {
      let done = false;
      const finish = (error, value) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        calls.delete(cancel);
        if (error) reject(error);
        else resolve(value);
      };
      const cancel = (e) => finish(e), timer = setTimeout(() => {
        const e = new ViatomError8("deadline");
        finish(e);
        fault(e);
      }, timeout);
      calls.add(cancel);
      void Promise.resolve().then(() => {
        check();
        return fn();
      }).then(
        (value) => {
          try {
            check();
            finish(void 0, value);
          } catch (e) {
            finish(normalize(e));
          }
        },
        (e) => {
          const failure = normalize(e);
          finish(failure);
          fault(failure);
        }
      );
    });
  }
  async function observe(report) {
    if (s.onReport)
      await bounded2(async () => {
        await s.onReport({
          ...report,
          raw: report.raw.slice(),
          bytes: report.bytes.slice()
        });
      });
  }
  function close() {
    if (closing) return closing;
    closed = true;
    o.signal?.removeEventListener("abort", abort);
    try {
      events?.removeEventListener("disconnect", lost);
    } catch {
    }
    for (const cancel of [...calls])
      cancel(reason ?? new ViatomError8("closed"));
    life.abort();
    return closing = port.close().catch(() => ({ forced: true }));
  }
  try {
    o.signal?.addEventListener("abort", abort, { once: true });
    events?.addEventListener("disconnect", lost);
  } catch {
    void close();
    throw new ViatomError8("transport");
  }
  const ready = port.ready.catch((e) => {
    fault(e);
    throw normalize(e);
  });
  void ready.catch(() => {
  });
  return {
    id: expectedDeviceId,
    maxWriteBytes: 63,
    ready,
    get closed() {
      return closed || port.closed;
    },
    close,
    identity: () => ({ ...identity }),
    stats: () => ({
      receivedReports,
      writtenReports,
      receivedBytes,
      writtenBytes
    }),
    async subscribe(fn) {
      await ready;
      check();
      if (subscribed) throw new ViatomError8("busy");
      if (typeof fn !== "function") throw new ViatomError8("input");
      subscribed = true;
      receive = fn;
      void (async () => {
        while (!closed) {
          const packet = await port.read({ signal: life.signal });
          check();
          const decoded = decodeViatomHidReport(packet.bytes, packet.reportId);
          receivedReports++;
          receivedBytes += decoded.bytes.length;
          await observe({
            direction: "received",
            reportId: 0,
            ...decoded,
            hostTimeMs: packet.receivedTimeMs
          });
          check();
          receive(decoded.bytes, packet.receivedTimeMs);
        }
      })().catch((e) => {
        if (!closed) fault(e);
      });
    },
    async write(input) {
      check();
      if (writing) throw new ViatomError8("busy");
      const raw = encodeViatomHidReport(input), bytes = raw.slice(1, raw[0] + 1);
      writing = true;
      try {
        await bounded2(async () => {
          await port.write(raw, { reportId: 0, signal: life.signal });
          writtenReports++;
          writtenBytes += bytes.length;
          await observe({
            direction: "written",
            reportId: 0,
            raw,
            bytes,
            hostTimeMs: Date.now()
          });
        });
      } finally {
        writing = false;
      }
    },
    async read() {
      throw new ViatomError8("unsupported");
    }
  };
}

// src/integrations/viatom/auth.ts
import {
  ViatomError as ViatomError9
} from "./viatom-types.js";
var viatomEncryptedReplyCommands = Object.freeze([
  0,
  4,
  5,
  225,
  228,
  241,
  242,
  243
]);
var salt = Uint8Array.of(
  194,
  167,
  207,
  80,
  218,
  254,
  216,
  133,
  168,
  248,
  247,
  234,
  196,
  67,
  53,
  243
);
function validateViatomTransport(input, deviceId) {
  if (!input || input.deviceId !== deviceId || input.notificationMode !== "notification")
    throw new ViatomError9("input");
  viatomBound(input.attMtu, 247, 517);
  return { deviceId, attMtu: input.attMtu, notificationMode: "notification" };
}
function encodeViatomOxy2Auth(unixSeconds, serialPrefix = "0000", encoding = "sdk-bit-shifts") {
  viatomBound(unixSeconds, 0, 4294967295);
  if (typeof serialPrefix !== "string" || !/^[\x20-\x7e]{4}$/.test(serialPrefix) || !["sdk-bit-shifts", "desktop-u32le"].includes(encoding))
    throw new ViatomError9("input");
  const out = new Uint8Array(16);
  for (let i = 0; i < 8; i++) out[i] = salt[i * 2];
  for (let i = 0; i < 4; i++) {
    out[8 + i] = serialPrefix.charCodeAt(i);
    out[12 + i] = unixSeconds >>> (encoding === "desktop-u32le" ? 8 * i : i) & 255;
  }
  for (let i = 0; i < 16; i++) out[i] ^= salt[i];
  return out;
}
function decodeViatomOxy2KeyReply(input) {
  const raw = viatomBytes(input, 20, 256);
  try {
    if ((raw[0] ^ salt[0]) !== 1 || (raw[1] ^ salt[1]) !== 16)
      throw new ViatomError9("access-required");
    return Uint8Array.from(
      { length: 16 },
      (_, i) => raw[4 + i] ^ salt[(4 + i) % 16]
    );
  } finally {
    raw.fill(0);
  }
}
function isViatomKeyAccess(a) {
  return a?.mode === "oxy2-ble-key-reply" || a?.mode === "oxy2-hid-key-reply";
}
function snapshotViatomAccess(a) {
  if (!a) return;
  if (isViatomKeyAccess(a) && (!Array.isArray(a.expectedFirmware) || a.expectedFirmware.length !== 4 || a.encryptedReplyCommands !== void 0 && (!Array.isArray(a.encryptedReplyCommands) || a.encryptedReplyCommands.length > viatomEncryptedReplyCommands.length)))
    throw new ViatomError9("input");
  if (a.mode === "t8520-no-reply" || a.mode === "oxy2-ble-key-reply")
    return {
      ...a,
      transport: typeof a.transport === "function" ? a.transport : { ...a.transport },
      ...isViatomKeyAccess(a) ? {
        expectedFirmware: [...a.expectedFirmware],
        encryptedReplyCommands: a.encryptedReplyCommands ? [...a.encryptedReplyCommands] : void 0
      } : {}
    };
  if (isViatomKeyAccess(a))
    return {
      ...a,
      expectedFirmware: [...a.expectedFirmware],
      encryptedReplyCommands: a.encryptedReplyCommands ? [...a.encryptedReplyCommands] : void 0
    };
  return { ...a };
}

// src/integrations/viatom/files.ts
import {
  ViatomError as ViatomError10
} from "./viatom-types.js";
function encodeViatomFileName(family, name) {
  const limit = family === "oxy" ? 64 : family === "oxy2" ? 16 : 0;
  if (!limit || typeof name !== "string" || name.length < 1 || name.length > limit || !/^[A-Za-z0-9_.-]+$/.test(name) || name === "." || name === "..")
    throw new ViatomError10("input");
  const bytes = new TextEncoder().encode(name), out = new Uint8Array(family === "oxy" ? bytes.length + 1 : 20);
  out.set(bytes);
  return out;
}
function decodeViatomFileList(family, input) {
  if (family === "oxy") {
    if (typeof input !== "string" || input.length > 8192)
      throw new ViatomError10("format");
    let text2 = input.trim();
    if (text2.startsWith("[")) {
      if (!text2.endsWith("]")) throw new ViatomError10("format");
      text2 = text2.slice(1, -1).trim();
    } else if (text2.endsWith("]")) throw new ViatomError10("format");
    if (!text2) return [];
    const names2 = text2.split(",");
    if (names2.length > 255) throw new ViatomError10("capacity");
    return names2.map((n, index) => {
      const name = n.trim();
      try {
        encodeViatomFileName("oxy", name);
      } catch {
        throw new ViatomError10("format");
      }
      return { name, index, size: null };
    });
  }
  if (family !== "oxy2" || typeof input === "string")
    throw new ViatomError10("input");
  const bytes = viatomBytes(input, 1, 4081), count = bytes[0];
  if (bytes.length !== 1 + 16 * count) throw new ViatomError10("format");
  return Array.from({ length: count }, (_, index) => {
    const rawName = bytes.slice(1 + 16 * index, 17 + 16 * index), zero = rawName.indexOf(0), end = zero < 0 ? 16 : zero;
    if (rawName.subarray(end).some((b) => b !== 0))
      throw new ViatomError10("format");
    const chars = rawName.subarray(0, end);
    if (chars.some((b) => b > 127)) throw new ViatomError10("format");
    const name = new TextDecoder().decode(chars);
    try {
      encodeViatomFileName("oxy2", name);
    } catch {
      throw new ViatomError10("format");
    }
    return { name, index, size: null, rawName };
  });
}

// src/integrations/viatom/client.ts
var bodyOf = (frame) => frame.decodedPayload ?? frame.payload;
function createViatom(input) {
  return createViatomDemandSession(input);
}
function createViatomDemandSession(input, bindings = {}) {
  const configuration = bindings.configuration ?? decodeViatomConfig, parameters = bindings.parameters, decodeLiveBinding = bindings.live ?? decodeViatomLive;
  const o = {
    ...input,
    hid: input.hid ? { ...input.hid } : void 0,
    source: createSource({
      ...input.source,
      deviceId: input.expectedDeviceId
    }),
    fileAccess: snapshotViatomAccess(input.fileAccess),
    expectedInfo: snapshotViatomIdentity(input.expectedInfo, input.family),
    expectedInfoPayload: snapshotViatomBinaryIdentity(
      input.expectedInfoPayload,
      input.family
    )
  }, timeout = viatomBound(o.timeoutMs ?? 5e3, 1, 3e5), closeTimeout = viatomBound(o.closeTimeoutMs ?? 2e3, 1, 3e4), pause = viatomBound(
    o.writePauseMs ?? (o.family === "oxy" ? 20 : 0),
    0,
    1e3
  ), decoder = createViatomDecoder(o.family, o.maxPayloadBytes);
  if (!["oxy", "oxy2"].includes(o.family) || typeof o.expectedDeviceId !== "string" || !o.expectedDeviceId.length || o.expectedDeviceId.length > 256 || [o.device, o.hid, o.openLink].filter(Boolean).length !== 1 || o.expectedSerial !== void 0 && (!["string", "number"].includes(typeof o.expectedSerial) || !String(o.expectedSerial).length || String(o.expectedSerial).length > 256 || typeof o.expectedSerial === "number" && !Number.isFinite(o.expectedSerial)))
    throw new ViatomError11("input");
  if (o.hid) {
    if (o.family !== "oxy2") throw new ViatomError11("unsupported");
    validateViatomHid(o.hid, o.expectedDeviceId);
  }
  if (o.fileAccess) {
    if (o.family !== "oxy2") throw new ViatomError11("input");
    if (o.fileAccess.mode === "host-prepared-plaintext")
      viatomBound(o.fileAccess.maxChunkBytes, 1, 512);
    else if (o.fileAccess.mode === "t8520-no-reply" || o.fileAccess.mode === "o2rings-hid-no-reply") {
      const a = o.fileAccess;
      if (!(a.mode === "t8520-no-reply" ? ["2D010001", "2D010002"] : ["2D010001"]).includes(a.expectedBranch) || (a.mode === "t8520-no-reply" ? !!o.hid : !o.hid) || a.autoRtSwitch !== 0 || a.clearFileReadState !== void 0 && typeof a.clearFileReadState !== "boolean")
        throw new ViatomError11("input");
      if (a.mode === "t8520-no-reply" && typeof a.transport !== "function")
        validateViatomTransport(a.transport, o.expectedDeviceId);
      viatomBound(a.quietMs ?? 1e3, 100, 5e3);
      encodeViatomOxy2Auth(
        a.unixSeconds ?? Math.floor(Date.now() / 1e3),
        a.serialPrefix,
        a.mode === "o2rings-hid-no-reply" ? "desktop-u32le" : "sdk-bit-shifts"
      ).fill(0);
    } else if (isViatomKeyAccess(o.fileAccess)) {
      const a = o.fileAccess;
      if (typeof a.expectedBranch !== "string" || !/^[\x20-\x7e]{8}$/.test(a.expectedBranch) || a.expectedFirmware.some(
        (v) => !Number.isInteger(v) || v < 0 || v > 255
      ) || typeof a.createCipher !== "function" || a.autoRtSwitch !== 0 || (a.mode === "oxy2-hid-key-reply" ? !o.hid : !!o.hid) || !["sdk-bit-shifts", "desktop-u32le"].includes(a.authEncoding) || a.clearFileReadState !== void 0 && typeof a.clearFileReadState !== "boolean")
        throw new ViatomError11("input");
      if (a.mode === "oxy2-ble-key-reply" && typeof a.transport !== "function")
        validateViatomTransport(a.transport, o.expectedDeviceId);
      viatomBound(a.authTimeoutMs ?? 1e3, 1, 1e4);
      if (a.encryptedReplyCommands && (new Set(a.encryptedReplyCommands).size !== a.encryptedReplyCommands.length || a.encryptedReplyCommands.some(
        (c) => !viatomEncryptedReplyCommands.includes(c)
      )))
        throw new ViatomError11("input");
      encodeViatomOxy2Auth(
        a.unixSeconds ?? Math.floor(Date.now() / 1e3),
        a.serialPrefix,
        a.authEncoding
      ).fill(0);
    } else throw new ViatomError11("input");
  }
  if (o.signal?.aborted) throw new ViatomError11("aborted");
  const life = new AbortController(), pending = /* @__PURE__ */ new Set();
  let link, owned = false, closed = false, busy = false, live = true, readyDone = false, info, closing, sequence = 0, polls = 0, rawPpgSamples = 0, frames = 0, ignored = 0;
  let failure;
  let infoResponse;
  const cipherOwner = createViatomCipherOwner({
    signal: life.signal,
    maxPayloadBytes: o.maxPayloadBytes ?? 8192
  });
  const encryptedReplies = new Set(
    isViatomKeyAccess(o.fileAccess) ? o.fileAccess.encryptedReplyCommands ?? viatomEncryptedReplyCommands : []
  );
  let hidLink;
  let authGuard = false, authAttempted = false, autoRtSwitch = "not-written", preparation;
  let fileState = "none";
  let request;
  const check = () => {
    if (closed || !live)
      throw new ViatomError11(o.signal?.aborted ? "aborted" : "closed");
  };
  const normalize = (e) => e instanceof ViatomError11 ? e : new ViatomError11("transport");
  const track = (p) => {
    pending.add(p);
    void p.finally(() => pending.delete(p)).catch(() => {
    });
    return p;
  };
  const fail = (e) => {
    failure ??= e ? normalize(e) : new ViatomError11("transport");
    request?.reject(failure);
    void close();
  };
  async function bounded2(fn, ms = timeout) {
    check();
    let timer;
    let cancelled;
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
            failure ??= new ViatomError11("deadline");
            reject(failure);
            void close();
          }, ms);
        }),
        new Promise((_, reject) => {
          cancelled = () => reject(
            failure ?? new ViatomError11(o.signal?.aborted ? "aborted" : "closed")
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
  function receive(bytes, receivedTimeMs = Date.now()) {
    if (closed) return;
    try {
      if (!Number.isSafeInteger(receivedTimeMs)) throw new ViatomError11("input");
      for (const f of decoder.push(bytes)) {
        frames++;
        if (authAttempted && f.command === 255 && !(isViatomKeyAccess(o.fileAccess) && request?.command === 255)) {
          f.payload.fill(0);
          f.raw.fill(0);
          throw new ViatomError11("access-required", f.status);
        }
        if (authGuard) throw new ViatomError11("ownership");
        const r = request;
        if (!r) {
          if (++ignored > 64) throw new ViatomError11("capacity");
          continue;
        }
        if (f.sequence !== r.sequence || o.family === "oxy2" && f.command !== r.command)
          throw new ViatomError11("ownership");
        if (f.status !== (o.family === "oxy" ? 0 : 1))
          throw new ViatomError11(
            f.status === 242 ? "access-required" : "device",
            f.status
          );
        request = void 0;
        r.resolve({ ...f, receivedTimeMs });
      }
    } catch (e) {
      fail(e);
    }
  }
  async function writeFrame(bytes, sensitive = false) {
    const limit = Math.min(o.hid ? 63 : 20, link.maxWriteBytes);
    for (let p = 0; p < bytes.length; p += limit) {
      check();
      const part = bytes.slice(p, p + limit);
      try {
        await track(link.write(part));
      } finally {
        if (sensitive) part.fill(0);
      }
      if (p + limit < bytes.length && pause)
        await new Promise((r) => setTimeout(r, pause));
    }
  }
  async function exchange(command, body = new Uint8Array(0), block = 0, deadline = timeout) {
    check();
    if (request) throw new ViatomError11("busy");
    const seq = o.family === "oxy" ? viatomBound(block, 0, 65535) : sequence++ & 255;
    return bounded2(async () => {
      let wire = body;
      const sessionCipher = cipherOwner.provider;
      if (sessionCipher && body.length && command !== 255) {
        wire = viatomBytes(
          await track(Promise.resolve(cipherOwner.encrypt(body.slice()))),
          16,
          o.maxPayloadBytes ?? 8192
        );
        if (wire.length !== Math.ceil((body.length + 1) / 16) * 16)
          throw new ViatomError11("format");
      }
      check();
      const bytes = encodeViatomRequest(o.family, command, seq, wire);
      let resolve, reject;
      const reply = new Promise((a, b) => {
        resolve = a;
        reject = b;
      });
      void reply.catch(() => {
      });
      request = { command, sequence: seq, resolve, reject };
      try {
        await writeFrame(bytes, command === 255);
        const frame = await reply;
        if (sessionCipher && encryptedReplies.has(command) && frame.payload.length) {
          if (frame.payload.length % 16) throw new ViatomError11("format");
          const decoded = viatomBytes(
            await track(
              Promise.resolve(cipherOwner.decrypt(frame.payload.slice()))
            ),
            Math.max(0, frame.payload.length - 16),
            frame.payload.length - 1
          );
          check();
          return {
            ...frame,
            decodedPayload: decoded,
            cipher: "aes-128-ecb-pkcs7"
          };
        }
        return frame;
      } finally {
        request = void 0;
        if (command === 255) bytes.fill(0);
      }
    }, deadline);
  }
  async function prepareNativeFiles() {
    const a = o.fileAccess;
    if (!a || a.mode === "host-prepared-plaintext" || isViatomKeyAccess(a))
      return;
    if (info?.family !== "oxy2" || new TextDecoder().decode(info.branchBytes) !== a.expectedBranch)
      throw new ViatomError11("ownership");
    if (a.mode === "o2rings-hid-no-reply" && info.firmware.some((v, i) => v !== [1, 0, 5, 0][i]))
      throw new ViatomError11("ownership");
    let transport;
    if (a.mode === "t8520-no-reply") {
      const observe = a.transport;
      transport = validateViatomTransport(
        typeof observe === "function" ? await bounded2(
          async () => observe({ deviceId: o.expectedDeviceId, signal: life.signal })
        ) : observe,
        o.expectedDeviceId
      );
    } else if (!hidLink) throw new ViatomError11("input");
    const quiet = a.quietMs ?? 1e3;
    authGuard = true;
    authAttempted = true;
    try {
      await bounded2(async () => {
        const token = encodeViatomOxy2Auth(
          a.unixSeconds ?? Math.floor(Date.now() / 1e3),
          a.serialPrefix,
          a.mode === "o2rings-hid-no-reply" ? "desktop-u32le" : "sdk-bit-shifts"
        );
        const frame = encodeViatomRequest("oxy2", 255, 0, token);
        try {
          await writeFrame(frame, true);
        } finally {
          token.fill(0);
          frame.fill(0);
        }
        await new Promise((resolve, reject) => {
          const done = () => {
            clearTimeout(timer);
            life.signal.removeEventListener("abort", cancel);
            resolve();
          };
          const cancel = () => {
            clearTimeout(timer);
            life.signal.removeEventListener("abort", cancel);
            reject(failure ?? new ViatomError11("closed"));
          };
          const timer = setTimeout(done, quiet);
          life.signal.addEventListener("abort", cancel, { once: true });
          if (life.signal.aborted) cancel();
        });
        if (decoder.bufferedBytes) throw new ViatomError11("format");
      }, timeout + quiet);
    } finally {
      authGuard = false;
    }
    check();
    sequence = 0;
    autoRtSwitch = "possibly-zero";
    const auto = await exchange(16, Uint8Array.of(0));
    if (auto.payload.length) throw new ViatomError11("format");
    autoRtSwitch = "zero-acknowledged";
    const configurationRaw = await exchange(0), configuration2 = decodeViatomConfig(configurationRaw.payload);
    let fileReadReset;
    if (a.clearFileReadState) {
      fileState = "possibly-open";
      fileReadReset = await exchange(244);
      if (fileReadReset.payload.length) throw new ViatomError11("format");
      fileState = "closed";
    }
    const receipt = {
      auth: "no-reply-observed",
      quietMs: quiet,
      autoRtSwitch: "zero-acknowledged",
      configuration: configuration2,
      configurationRaw,
      fileReadReset,
      completedTimeMs: Date.now()
    };
    preparation = a.mode === "t8520-no-reply" ? {
      ...receipt,
      profile: a.mode,
      branch: a.expectedBranch,
      transport: { ...transport, kind: "ble" }
    } : {
      ...receipt,
      profile: a.mode,
      branch: a.expectedBranch,
      transport: hidLink.identity()
    };
  }
  const stopCipher = () => cipherOwner.close();
  async function prepareKeyFiles() {
    const a = o.fileAccess;
    if (!isViatomKeyAccess(a)) return;
    const pinned = () => {
      if (info?.family !== "oxy2" || new TextDecoder().decode(info.branchBytes) !== a.expectedBranch || info.firmware.some((v, i) => v !== a.expectedFirmware[i]))
        throw new ViatomError11("ownership");
    };
    pinned();
    const observe = a.mode === "oxy2-ble-key-reply" ? a.transport : void 0;
    const transport = a.mode === "oxy2-ble-key-reply" ? validateViatomTransport(
      typeof observe === "function" ? await bounded2(
        async () => observe({
          deviceId: o.expectedDeviceId,
          signal: life.signal
        })
      ) : observe,
      o.expectedDeviceId
    ) : hidLink.identity();
    authAttempted = true;
    const token = encodeViatomOxy2Auth(
      a.unixSeconds ?? Math.floor(Date.now() / 1e3),
      a.serialPrefix,
      a.authEncoding
    );
    let auth, key;
    try {
      auth = await exchange(255, token, 0, a.authTimeoutMs ?? 1e3);
      key = decodeViatomOxy2KeyReply(auth.payload);
      await bounded2(async () => {
        const material = key;
        key = void 0;
        await cipherOwner.open(material, a.createCipher);
        if (closed) throw new ViatomError11("closed");
      });
    } finally {
      token.fill(0);
      auth?.payload.fill(0);
      auth?.raw.fill(0);
      key?.fill(0);
    }
    check();
    autoRtSwitch = "possibly-zero";
    const auto = await exchange(16, Uint8Array.of(0));
    if (bodyOf(auto).length) throw new ViatomError11("format");
    autoRtSwitch = "zero-acknowledged";
    const configurationRaw = await exchange(0), configuration2 = decodeViatomConfig(bodyOf(configurationRaw));
    infoResponse = await exchange(225);
    info = decodeViatomInfo("oxy2", bodyOf(infoResponse));
    pinned();
    pinViatomInfo(info, o.expectedSerial, o.expectedInfo);
    pinViatomBinaryInfo(info, o.expectedInfoPayload);
    let fileReadReset;
    if (a.clearFileReadState) {
      fileState = "possibly-open";
      fileReadReset = await exchange(244);
      if (bodyOf(fileReadReset).length) throw new ViatomError11("format");
      fileState = "closed";
    }
    const receipt = {
      branch: a.expectedBranch,
      firmware: [...a.expectedFirmware],
      auth: "key-reply-observed",
      cipher: "aes-128-ecb-pkcs7",
      authEncoding: a.authEncoding,
      encryptedReplyCommands: [
        ...encryptedReplies
      ],
      autoRtSwitch: "zero-acknowledged",
      configuration: configuration2,
      configurationRaw,
      fileReadReset,
      completedTimeMs: Date.now()
    };
    preparation = a.mode === "oxy2-ble-key-reply" ? {
      ...receipt,
      profile: a.mode,
      transport: {
        ...transport,
        kind: "ble"
      }
    } : { ...receipt, profile: a.mode, transport: hidLink.identity() };
  }
  const abort = () => {
    void close();
  };
  o.signal?.addEventListener("abort", abort, { once: true });
  const ready = (async () => {
    link = await bounded2(async () => {
      const candidate = await (o.openLink ? o.openLink(life.signal, fail) : o.hid ? hidLink = openViatomHidLink(o.hid, o.expectedDeviceId, {
        signal: life.signal,
        timeoutMs: timeout,
        closeTimeoutMs: closeTimeout,
        onError: fail
      }) : openCommandGatt(
        {
          device: o.device,
          expectedDeviceId: o.expectedDeviceId,
          protocol: viatomGatt[o.family],
          Error: ViatomError11
        },
        life.signal,
        fail
      ));
      if (closed) {
        if (!owners2.has(candidate)) await candidate.close();
        throw new ViatomError11("closed");
      }
      return candidate;
    });
    if (!link || link.closed || owners2.has(link))
      throw new ViatomError11("ownership");
    owners2.add(link);
    owned = true;
    if (link.id !== o.expectedDeviceId) throw new ViatomError11("ownership");
    viatomBound(link.maxWriteBytes, 1, 512);
    await bounded2(() => link.ready);
    await bounded2(() => link.subscribe(receive));
    const frame = await exchange(o.family === "oxy" ? 20 : 225);
    infoResponse = frame;
    info = decodeViatomInfo(o.family, frame.payload);
    pinViatomInfo(info, o.expectedSerial, o.expectedInfo);
    pinViatomBinaryInfo(info, o.expectedInfoPayload);
    check();
    await prepareNativeFiles();
    await prepareKeyFiles();
    check();
    readyDone = true;
  })().catch((error) => {
    throw normalize(error);
  });
  void ready.catch((e) => fail(e));
  function close() {
    if (closing) return closing;
    closed = true;
    decoder.reset();
    o.signal?.removeEventListener("abort", abort);
    request?.reject(new ViatomError11(o.signal?.aborted ? "aborted" : "closed"));
    request = void 0;
    closing = new Promise((resolve) => {
      let done = false;
      const finish = (r) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve(r);
      };
      const timer = setTimeout(() => {
        live = false;
        if (owned || !link) life.abort();
        void (owned ? link?.close() : void 0);
        finish({
          forced: true,
          linkClosed: false,
          nativeAcquisitionStopped: false,
          fileReadClosed: fileState === "none" ? null : fileState === "closed",
          autoRtSwitch,
          cipherClosed: cipherOwner.closedReceipt
        });
      }, closeTimeout);
      void Promise.resolve().then(async () => {
        if (owned || !link) life.abort();
        const cipherStop = stopCipher();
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
        live = false;
        if (owned && link && linkClosed) {
          await Promise.allSettled([...pending]);
          owners2.delete(link);
        } else if (!link && pending.size) forced = true;
        await cipherStop;
        finish({
          forced: forced || cipherOwner.closedReceipt === false,
          linkClosed,
          nativeAcquisitionStopped: false,
          fileReadClosed: fileState === "none" ? null : fileState === "closed",
          autoRtSwitch,
          cipherClosed: cipherOwner.closedReceipt
        });
      }).catch(
        () => finish({
          forced: true,
          linkClosed: false,
          nativeAcquisitionStopped: false,
          fileReadClosed: fileState === "none" ? null : fileState === "closed",
          autoRtSwitch,
          cipherClosed: cipherOwner.closedReceipt
        })
      );
    });
    return closing;
  }
  async function operation(fn, signal) {
    check();
    if (busy) throw new ViatomError11("busy");
    busy = true;
    const cancelled = () => fail(new ViatomError11("aborted"));
    signal?.addEventListener("abort", cancelled, { once: true });
    try {
      if (signal?.aborted) cancelled();
      await ready;
      check();
      return await fn();
    } catch (e) {
      void close();
      throw normalize(e);
    } finally {
      signal?.removeEventListener("abort", cancelled);
      busy = false;
    }
  }
  const checkFileAccess = () => {
    check();
    if (o.family === "oxy2" && !o.fileAccess)
      throw new ViatomError11("access-required");
  };
  async function readFile(name, options = {}) {
    const body = encodeViatomFileName(o.family, name), max = viatomBound(options.maxBytes ?? 4194304, 1, 67108864), maxChunks = viatomBound(options.maxChunks ?? 8192, 1, 65536), duration = viatomBound(options.timeoutMs ?? 12e4, 1, 36e5), signal = options.signal, onChunk = options.onChunk;
    if (onChunk !== void 0 && typeof onChunk !== "function")
      throw new ViatomError11("input");
    if (signal?.aborted) throw new ViatomError11("aborted");
    checkFileAccess();
    return operation(async () => {
      const timer = setTimeout(
        () => fail(new ViatomError11("deadline")),
        duration
      );
      let start, end, attempted = false;
      try {
        if (signal?.aborted) {
          fail(new ViatomError11("aborted"));
          check();
        }
        attempted = true;
        fileState = "possibly-open";
        start = await exchange(o.family === "oxy" ? 3 : 242, body);
        const startBody = bodyOf(start);
        if (startBody.length < 4) throw new ViatomError11("format");
        const size = new DataView(
          startBody.buffer,
          startBody.byteOffset,
          startBody.byteLength
        ).getUint32(0, true);
        if (size === 0) throw new ViatomError11("format");
        if (size > max) throw new ViatomError11("capacity");
        const bytes = new Uint8Array(size);
        let offset = 0, chunks = 0;
        while (offset < size) {
          if (chunks >= maxChunks) throw new ViatomError11("capacity");
          const position = new Uint8Array(4);
          new DataView(position.buffer).setUint32(0, offset, true);
          const frame = await exchange(
            o.family === "oxy" ? 4 : 243,
            o.family === "oxy" ? void 0 : position,
            chunks
          ), n = bodyOf(frame).length;
          if (!n || n > size - offset) throw new ViatomError11("format");
          if (o.fileAccess && n > (o.fileAccess.mode === "host-prepared-plaintext" ? o.fileAccess.maxChunkBytes : 512))
            throw new ViatomError11("capacity");
          bytes.set(bodyOf(frame), offset);
          if (onChunk)
            await bounded2(async () => {
              await onChunk({
                source: o.source,
                family: o.family,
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
        end = await exchange(o.family === "oxy" ? 5 : 244);
        fileState = "closed";
        return {
          source: o.source,
          family: o.family,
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
          if (attempted && !end && !closed) {
            await exchange(o.family === "oxy" ? 5 : 244);
            fileState = "closed";
          }
        } finally {
          clearTimeout(timer);
        }
      }
    }, signal);
  }
  return Object.freeze({
    ready,
    get closed() {
      return closed;
    },
    metadata() {
      if (!info || !readyDone) throw new ViatomError11("closed");
      return {
        family: o.family,
        deviceId: o.expectedDeviceId,
        info: structuredClone(info),
        infoResponse: structuredClone(infoResponse),
        mode: isViatomKeyAccess(o.fileAccess) ? "file-sync-encrypted" : o.fileAccess ? "file-sync-plaintext" : "read-only-plaintext",
        preparation: preparation ? structuredClone(preparation) : void 0,
        hid: hidLink?.identity(),
        expectedSerial: o.expectedSerial === void 0 ? void 0 : String(o.expectedSerial)
      };
    },
    close,
    stats: () => ({ frames, polls, ignored, hid: hidLink?.stats() }),
    listFiles: async () => {
      checkFileAccess();
      return operation(async () => {
        if (o.family === "oxy2" && o.expectedInfoPayload) {
          const refreshed = await exchange(225), next = decodeViatomInfo("oxy2", bodyOf(refreshed));
          pinViatomInfo(next, o.expectedSerial, o.expectedInfo);
          pinViatomBinaryInfo(next, o.expectedInfoPayload);
          info = next;
          infoResponse = refreshed;
        }
        const raw = await exchange(o.family === "oxy" ? 20 : 241);
        if (o.family === "oxy") {
          const next = decodeViatomInfo("oxy", bodyOf(raw));
          if (next.family !== "oxy") throw new ViatomError11("format");
          pinViatomInfo(next, o.expectedSerial, o.expectedInfo);
          info = next;
          infoResponse = raw;
          if (typeof next.FileList !== "string")
            throw new ViatomError11("unsupported");
          return {
            source: o.source,
            family: o.family,
            files: decodeViatomFileList("oxy", next.FileList),
            raw
          };
        }
        return {
          source: o.source,
          family: o.family,
          files: decodeViatomFileList("oxy2", bodyOf(raw)),
          raw
        };
      });
    },
    readFile,
    getInfo: () => operation(async () => {
      const raw = await exchange(o.family === "oxy" ? 20 : 225), r = decodeViatomInfo(o.family, bodyOf(raw));
      pinViatomInfo(r, o.expectedSerial, o.expectedInfo);
      pinViatomBinaryInfo(r, o.expectedInfoPayload);
      info = r;
      infoResponse = raw;
      return structuredClone(r);
    }),
    ...o.family === "oxy2" ? {
      getConfig: () => operation(async () => configuration(bodyOf(await exchange(0))))
    } : {},
    ...o.family === "oxy2" && parameters ? {
      getParameters: () => operation(async () => {
        const frame = await exchange(2);
        return {
          data: parameters(bodyOf(frame)),
          frame,
          source: o.source
        };
      })
    } : {},
    getRawPpg: () => operation(async () => {
      const frame = await exchange(
        o.family === "oxy" ? 28 : 5,
        o.family === "oxy" ? Uint8Array.of(0) : Uint8Array.of(7, 1)
      ), data = o.family === "oxy" ? decodeViatomRawPpg(bodyOf(frame)) : decodeViatomOxy2Ppg(bodyOf(frame)), receivedTimeMs = frame.receivedTimeMs, startIndex = rawPpgSamples;
      if (data.kind === "samples") rawPpgSamples += data.count;
      return {
        kind: "raw-ppg",
        source: o.source,
        data,
        frame,
        receivedTimeMs,
        index: polls++,
        startIndex,
        clock: { kind: "utc-ms", timeMs: receivedTimeMs },
        clockBasis: "host-receipt"
      };
    }),
    getBattery: () => operation(
      async () => o.family === "oxy2" ? decodeViatomBattery(bodyOf(await exchange(228))) : decodeViatomLive("oxy", 23, (await exchange(23)).payload)
    ),
    read: () => operation(async () => {
      const frames2 = [], readings = [];
      for (const command of o.family === "oxy" ? [23, ...o.waveform ? [27] : []] : [4]) {
        const f = await exchange(
          command,
          command === 27 ? Uint8Array.of(0) : void 0
        );
        frames2.push(f);
        readings.push(decodeLiveBinding(o.family, command, bodyOf(f)));
      }
      const receivedTimeMs = frames2[frames2.length - 1].receivedTimeMs;
      return {
        kind: "live",
        source: o.source,
        receivedTimeMs,
        index: polls++,
        readings,
        frames: frames2,
        clock: { kind: "utc-ms", timeMs: receivedTimeMs },
        clockBasis: "host-receipt"
      };
    })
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

// src/integrations/viatom/device.ts
import {
  ViatomError as ViatomError12
} from "./viatom-types.js";
function project(k, r) {
  if (r.kind === "raw-ppg") return k === "ppg" ? r.data : void 0;
  if (k === "profile") return r.kind === "profile" ? r.profile : void 0;
  if (r.kind === "profile") return;
  if (r.kind === "recording" && r.block.count === 0) return;
  if (k === "activity") return r;
  if (k === "oxygenSaturation" || k === "heartRate") {
    const spo2 = k === "oxygenSaturation";
    if (r.kind === "recording")
      return {
        values: spo2 ? r.block.spo2 : r.block.pulseRate,
        invalid: spo2 ? r.block.spo2Invalid : r.block.pulseInvalid,
        unit: spo2 ? "%" : "bpm",
        sampleIndices: r.block.sampleIndices,
        clockBasis: "sample-index"
      };
    return {
      values: spo2 ? Uint8Array.from(r.readings, (v) => v.spo2) : Uint16Array.from(r.readings, (v) => v.pulseRate),
      invalid: Uint8Array.from(
        r.readings,
        (v) => (spo2 ? v.spo2Invalid : v.pulseInvalid) ? 1 : 0
      ),
      unit: spo2 ? "%" : "bpm",
      clockBasis: "host-receipt"
    };
  }
  if (k === "ppg")
    return r.kind === "live" ? r.readings.flatMap((v) => v.wave ? [v.wave] : []) : void 0;
  if (k === "events")
    return {
      data: {
        events: r.kind === "recording" ? Array.from(r.block.flags).flatMap((f, i) => {
          const mask = r.metadata.family === "oxy" ? 224 : 192;
          return f & mask ? [
            {
              clock: {
                kind: "sample",
                index: r.block.start + i,
                clockId: `viatom-recording:${r.source.connectionId}`
              },
              code: { system: "viatom/native-flags", value: f },
              channel: "oximetry"
            }
          ] : [];
        }) : r.readings.flatMap(
          (v, i) => v.sensor !== void 0 ? [
            {
              clock: r.clock,
              code: {
                system: "viatom/sensor-state",
                value: v.sensor
              },
              channel: i
            }
          ] : []
        )
      },
      raw: [r],
      done: r.kind === "recording" && r.block.done
    };
}
var checkMapping = (m, file = false) => {
  if (!m || !Object.keys(m).length || Object.entries(m).some(
    ([k, v]) => ![
      "oxygenSaturation",
      "heartRate",
      ...file ? [] : ["ppg"],
      "activity",
      "events",
      "profile"
    ].includes(k) || v !== true && !(k === "ppg" && !file && v === "raw-optical")
  ))
    throw new ViatomError12("input");
};
function viatomDevice(mapping2, input) {
  return viatomLiveDevice(
    mapping2,
    input,
    (o, signal) => createViatom({ ...o, signal })
  );
}
function viatomLiveDevice(mapping2, input, open) {
  checkMapping(mapping2);
  const source = createSource({
    ...input.source,
    deviceId: input.expectedDeviceId
  }), o = {
    ...input,
    hid: input.hid ? { ...input.hid } : void 0,
    source,
    fileAccess: snapshotViatomAccess(input.fileAccess),
    expectedInfo: snapshotViatomIdentity(input.expectedInfo, input.family),
    expectedInfoPayload: snapshotViatomBinaryIdentity(
      input.expectedInfoPayload,
      input.family
    )
  }, selected = { ...mapping2 };
  if (selected.ppg === true && o.family === "oxy" && !o.waveform)
    throw new ViatomError12("input");
  const routes = Object.fromEntries(
    Object.keys(selected).map((k) => [
      k,
      {
        read: async (c) => {
          if (k === "profile")
            return { kind: "profile", source, profile: c.metadata() };
          if (k === "ppg" && selected.ppg === "raw-optical") {
            if (!("getRawPpg" in c)) throw new ViatomError12("unsupported");
            return c.getRawPpg();
          }
          return c.read();
        },
        select: (r) => project(k, r)
      }
    ])
  );
  return pullDevice({
    id: `viatom:${o.family}`,
    transport: source.transport,
    routes,
    connect: (_input, signal) => open(o, signal)
  });
}
function viatomRecordingDevice(mapping2, input) {
  checkMapping(mapping2, true);
  const o = { ...input, source: createSource(input.source) }, batch = viatomBound(o.batchSamples ?? 256, 1, 4096), selected = { ...mapping2 };
  const routes = Object.fromEntries(
    Object.keys(selected).map((k) => [
      k,
      {
        read: async (c) => k === "profile" ? { kind: "profile", source: o.source, profile: c.metadata() } : c.read(),
        select: (r) => project(k, r)
      }
    ])
  );
  return pullDevice({
    id: `viatom:recording:${o.family}`,
    transport: o.source.transport,
    routes,
    connect: async (_input, signal) => {
      const bytes = await o.open(signal);
      if (signal.aborted) throw new ViatomError12("aborted");
      let reader = openViatomRecording(bytes, o), cursor = 0;
      return {
        get closed() {
          return !reader;
        },
        metadata() {
          if (!reader) throw new ViatomError12("closed");
          return reader.metadata();
        },
        bytes() {
          if (!reader) throw new ViatomError12("closed");
          return reader.bytes();
        },
        async read() {
          if (!reader) throw new ViatomError12("closed");
          const metadata = reader.metadata(), block = reader.readBlock(
            cursor,
            Math.min(batch, metadata.samples - cursor)
          );
          cursor += block.count;
          return {
            kind: "recording",
            source: o.source,
            metadata,
            block
          };
        },
        async close() {
          reader = void 0;
          return { forced: false };
        }
      };
    },
    isDone: (r) => r.kind === "recording" && r.block.done
  });
}

// src/integrations/viatom/ecg/codec.ts
import { ViatomError as ViatomError14, viatomGatt as viatomGatt2 } from "./viatom-types.js";

// src/integrations/viatom/ecg/gain.ts
import { ViatomError as ViatomError13 } from "./viatom-types.js";
function viatomEcgGain(calibration) {
  if (calibration === "native-counts") return null;
  if (calibration === "documented-0.002467") return 2467e-6;
  if (calibration === "sdk-analog-ratio") return 1.0035 * 1800 / (4096 * 178.74);
  throw new ViatomError13("input");
}

// src/integrations/viatom/ecg/codec.ts
var viatomEcgGatt = viatomGatt2.oxy;
function decodeViatomEcgInfo(family, input) {
  if (!["er1", "er2", "er3", "lepod"].includes(family))
    throw new ViatomError14("input");
  const parsed = decodeViatomInfo("oxy2", input);
  if (parsed.family !== "oxy2") throw new ViatomError14("format");
  const { family: _wire, projectId: _reserved, ...data } = parsed;
  return {
    ...data,
    family,
    reserved18To19: data.raw.slice(18, 20),
    headerProfile: "lepu-info-maxlen31-serial38"
  };
}
function decodeViatomEcgLive(family, input, calibration = "native-counts") {
  if (!["er1", "er2"].includes(family)) throw new ViatomError14("input");
  const scale = viatomEcgGain(calibration);
  const raw = viatomBytes(input, 22), view = new DataView(raw.buffer), count = view.getUint16(20, true);
  if (raw.length !== 22 + count * 2) throw new ViatomError14("format");
  const values = new Int16Array(count), invalid = new Uint8Array(count), millivolts = scale === null ? null : new Float64Array(count);
  for (let i = 0; i < count; i++) {
    const n = view.getInt16(22 + i * 2, true);
    values[i] = n;
    invalid[i] = n === 32767 ? 1 : 0;
    if (millivolts) millivolts[i] = invalid[i] ? NaN : n * scale;
  }
  const hr = view.getUint16(0, true), flags = raw[2], run = raw[8], duration = view.getUint32(4, true);
  return {
    family,
    parameters: {
      heartRate: hr,
      heartRateInvalid: hr === 0 || hr === 65535,
      systemFlags: flags,
      rFlag: family === "er2" ? !!(flags & 1) : null,
      signalPoor: family === "er2" ? !!(flags & 4) : null,
      batteryState: family === "er2" ? flags >>> 6 : null,
      batteryPercent: raw[3],
      recordTimeRaw: duration,
      recordTimeSeconds: family === "er1" && !(run & 2) ? null : duration,
      runStatus: run,
      currentState: run & 15,
      lastState: run >>> 4,
      leadOn: family === "er1" ? (run & 7) !== 7 : null,
      raw: raw.slice(0, 20)
    },
    wave: {
      values,
      invalid,
      unit: "native-count",
      sampleRateHz: 125,
      millivolts,
      scaleMillivoltsPerCount: scale,
      calibration,
      raw: raw.slice(20)
    },
    raw
  };
}

// src/integrations/viatom/ecg/client.ts
import { ViatomError as ViatomError24 } from "./viatom-types.js";

// src/integrations/viatom/request-session.ts
import {
  ViatomError as ViatomError17,
  viatomGatt as viatomGatt4
} from "./viatom-types.js";

// src/integrations/viatom/command-session.ts
import {
  openCommandGatt as openCommandGatt2
} from "./command-gatt.js";
import { ViatomError as ViatomError16, viatomGatt as viatomGatt3 } from "./viatom-types.js";
import { viatomLinkOwners as owners3 } from "./viatom-ownership.js";

// src/integrations/viatom/bounded-queue.ts
import { ViatomError as ViatomError15 } from "./viatom-types.js";
function createViatomQueue(capacity) {
  const slots = new Array(viatomBound(capacity, 1, 65536));
  let head = 0, size = 0;
  return {
    get size() {
      return size;
    },
    push(value) {
      if (size === capacity) throw new ViatomError15("capacity");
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
    protocol: input.protocol ? { ...input.protocol } : viatomGatt3.oxy
  };
  if (typeof o.expectedDeviceId !== "string" || !o.expectedDeviceId || o.expectedDeviceId.length > 256 || [o.device, o.openLink].filter(Boolean).length !== 1 || typeof o.initialize !== "function" || o.openLink !== void 0 && typeof o.openLink !== "function" || typeof o.encode !== "function" || typeof o.matches !== "function" || typeof o.validate !== "function" || !o.decoder || typeof o.decoder.push !== "function" || o.onUnsolicited !== void 0 && typeof o.onUnsolicited !== "function")
    throw new ViatomError16("input");
  const timeout = viatomBound(o.timeoutMs ?? 5e3, 1, 3e5), closeTimeout = viatomBound(o.closeTimeoutMs ?? 2e3, 1, 3e4), pause = viatomBound(o.writePauseMs ?? 0, 0, 1e3), decoder = o.decoder, life = new AbortController(), pending = /* @__PURE__ */ new Set(), transformCapacity = viatomBound(o.maxPendingFrames ?? 32, 1, 4096), transformBudget = viatomBound(o.maxPendingBytes ?? 1048576, 1, 67108864), transforms = o.transformFrame ? createViatomQueue(transformCapacity) : void 0, sensitive = new Set(o.sensitiveCommands ?? []);
  if (o.transformFrame !== void 0 && (typeof o.transformFrame !== "function" || typeof o.frameBytes !== "function") || o.dispose !== void 0 && typeof o.dispose !== "function" || [...sensitive].some((n) => !Number.isInteger(n) || n < 0 || n > 255))
    throw new ViatomError16("input");
  let transforming = false, inFlightBytes = 0, pendingTransformFrames = 0, pendingTransformBytes = 0;
  if (o.signal?.aborted) throw new ViatomError16("aborted");
  let sequence = viatomBound(o.initialSequence ?? 0, 0, 254), link, owned = false, closed = false, busy = false, frames = 0, failure, closing, request;
  const normalize = (e) => e instanceof ViatomError16 ? e : new ViatomError16("transport");
  const check = () => {
    if (closed)
      throw failure ?? new ViatomError16(o.signal?.aborted ? "aborted" : "closed");
  };
  const track = (p) => {
    pending.add(p);
    void p.finally(() => pending.delete(p)).catch(() => {
    });
    return p;
  };
  const fail = (e) => {
    failure ??= e ? normalize(e) : new ViatomError16("transport");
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
            failure ??= new ViatomError16("deadline");
            reject(failure);
            void close();
          }, ms);
        }),
        new Promise((_, reject) => {
          cancelled = () => reject(
            failure ?? new ViatomError16(o.signal?.aborted ? "aborted" : "closed")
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
      if (!o.matches(stamped, r.sequence)) throw new ViatomError16("ownership");
      o.validate(stamped);
      request = void 0;
      r.resolve(stamped);
    } else if (!o.onUnsolicited?.(stamped)) throw new ViatomError16("ownership");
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
      if (!Number.isSafeInteger(receivedTimeMs)) throw new ViatomError16("input");
      parsed = decoder.push(bytes, channel);
      for (const frame of parsed) {
        frames++;
        const stamped = { ...frame, receivedTimeMs };
        if (transforms) {
          const charge = o.frameBytes(stamped);
          if (!Number.isSafeInteger(charge) || charge < 1)
            throw new ViatomError16("input");
          if (pendingTransformFrames >= transformCapacity || charge > transformBudget - pendingTransformBytes)
            throw new ViatomError16("capacity");
          transforms.push({ frame: stamped, bytes: charge });
          pendingTransformFrames++;
          pendingTransformBytes += charge;
        } else deliver(stamped);
      }
      if (transforms) void drainTransforms();
      if ((o.rejectPartialWithoutRequest ?? true) && !request && decoder.bufferedBytes)
        throw new ViatomError16("ownership");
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
          reject(failure ?? new ViatomError16("closed"));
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
    if (request) throw new ViatomError16("busy");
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
    if (request) throw new ViatomError16("busy");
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
      const candidate = await (o.openLink ? o.openLink(life.signal, fail) : openCommandGatt2(
        {
          device: o.device,
          expectedDeviceId: o.expectedDeviceId,
          protocol: o.protocol,
          Error: ViatomError16
        },
        life.signal,
        fail
      ));
      if (closed) {
        if (candidate && typeof candidate.close === "function" && !owners3.has(candidate))
          await candidate.close();
        throw new ViatomError16("closed");
      }
      return candidate;
    });
    if (!link || typeof link !== "object" || typeof link.close !== "function")
      throw new ViatomError16("input");
    if (owners3.has(link)) throw new ViatomError16("ownership");
    owners3.add(link);
    owned = true;
    if (typeof link.subscribe !== "function" || typeof link.write !== "function" || typeof link.closed !== "boolean")
      throw new ViatomError16("input");
    if (link.closed) throw new ViatomError16("ownership");
    if (link.id !== o.expectedDeviceId) throw new ViatomError16("ownership");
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
      failure ?? new ViatomError16(o.signal?.aborted ? "aborted" : "closed")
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
            if (!done) owners3.delete(link);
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
    if (busy) throw new ViatomError16("busy");
    busy = true;
    const cancelled = () => fail(new ViatomError16("aborted"));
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
    throw new ViatomError17("input");
  const responseStatus = viatomBound(o.responseStatus, 0, 255);
  if (o.accessRequiredStatus !== void 0)
    viatomBound(o.accessRequiredStatus, 0, 255);
  return createViatomCommandSession({
    ...o,
    protocol: viatomGatt4.oxy,
    // Separate internal argument prevents untyped caller option spreads from enabling push in demand facades.
    onUnsolicited: pushBinding,
    rejectPartialWithoutRequest: !pushBinding,
    decoder: createViatomDecoder(o.family, o.maxPayloadBytes),
    encode: (command, sequence, body) => encodeViatomRequest(o.family, command, sequence, body),
    matches: (frame, sequence) => (o.responseCounter ?? "echo-request") === "preserve" || frame.sequence === sequence,
    validate: (frame) => {
      if (frame.status !== responseStatus)
        throw new ViatomError17(
          frame.status === o.accessRequiredStatus ? "access-required" : "device",
          frame.status
        );
    }
  });
}

// src/integrations/viatom/file-transfer.ts
import { ViatomError as ViatomError18 } from "./viatom-types.js";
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
        throw new ViatomError18("input");
      const name = policy.displayName ? policy.displayName(selection) : selection;
      if (typeof name !== "string" || !name) throw new ViatomError18("input");
      const body = policy.encodeName ? policy.encodeName(selection) : encodeViatomFileName("oxy2", selection), max = viatomBound(options.maxBytes ?? 4194304, 1, 67108864), maxChunks = viatomBound(options.maxChunks ?? 8192, 1, 65536), duration = viatomBound(options.timeoutMs ?? 12e4, 1, 36e5), signal = options.signal, onChunk = options.onChunk;
      if (onChunk !== void 0 && typeof onChunk !== "function")
        throw new ViatomError18("input");
      if (signal?.aborted) throw new ViatomError18("aborted");
      return session.operation(async () => {
        const timer = setTimeout(
          () => session.fail(new ViatomError18("deadline")),
          duration
        );
        let end, attempted = false;
        try {
          attempted = true;
          state = "possibly-open";
          const start = await exchange(startCommand, body);
          if (policy.sizeReplyBytes ? start.payload.length !== policy.sizeReplyBytes : start.payload.length < 4)
            throw new ViatomError18("format");
          const size = new DataView(
            start.payload.buffer,
            start.payload.byteOffset,
            start.payload.byteLength
          ).getUint32(0, true);
          if (!size) throw new ViatomError18("format");
          if (size > max) throw new ViatomError18("capacity");
          const bytes = new Uint8Array(size);
          let offset = 0, chunks = 0;
          while (offset < size) {
            if (chunks >= maxChunks) throw new ViatomError18("capacity");
            const position = new Uint8Array(4);
            new DataView(position.buffer).setUint32(0, offset, true);
            const frame = await exchange(dataCommand, position), n = frame.payload.length;
            if (!n || n > size - offset) throw new ViatomError18("format");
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

// src/integrations/viatom/ecg/monitor-policy.ts
import { ViatomError as ViatomError19 } from "./viatom-types.js";
function snapshotMonitorPolicy(family, options = {}) {
  if (!["er3", "lepod"].includes(family) || !options || typeof options !== "object")
    throw new ViatomError19("input");
  const wave3 = options.wave ?? "preserve";
  if (wave3 === "preserve") return { wave: wave3 };
  if (!wave3 || typeof wave3 !== "object" || wave3.codec !== "delta8-mask16-v1")
    throw new ViatomError19("input");
  if (family === "lepod") {
    if (wave3.expectedCompressionType === void 0)
      throw new ViatomError19("input");
    viatomBound(wave3.expectedCompressionType, 0, 15);
  } else if (wave3.expectedCompressionType !== void 0)
    throw new ViatomError19("input");
  const maxFrames = viatomBound(wave3.maxFrames ?? 4096, 1, 65536), calibration = wave3.calibration ?? "native-counts";
  if (!["native-counts", "documented-0.00244", "sdk-0.00244140625"].includes(
    calibration
  ))
    throw new ViatomError19("input");
  return {
    wave: {
      codec: wave3.codec,
      maxFrames,
      calibration,
      ...family === "lepod" ? { expectedCompressionType: wave3.expectedCompressionType } : {}
    }
  };
}

// src/integrations/viatom/ecg/axis.ts
import { ViatomError as ViatomError20 } from "./viatom-types.js";
function decodeViatomEr1Axis(input) {
  const raw = viatomBytes(input, 18, 528), count = raw[17];
  if (raw.length !== 18 + count * 2) throw new ViatomError20("format");
  const d = new DataView(raw.buffer), values = new Int16Array(count);
  for (let i = 0; i < count; i++) values[i] = d.getInt16(18 + i * 2, true);
  return {
    values,
    samplingRateRaw: raw[0],
    samplingNum: count,
    header: raw.slice(0, 18),
    reserved: raw.slice(1, 17),
    raw,
    unit: "native-count",
    validity: "not-specified",
    organization: "flat-axis-words",
    axisOrder: null,
    sampleRateHz: null
  };
}

// src/integrations/viatom/ecg/config.ts
import { ViatomError as ViatomError21 } from "./viatom-types.js";
function decodeViatomEcgConfig(family, input, maxBytes = 8192) {
  if (!["er1", "er2", "er3", "lepod"].includes(family))
    throw new ViatomError21("input");
  const raw = viatomBytes(input, 0, viatomBound(maxBytes, 1, 65535)), monitor = family === "er3" || family === "lepod";
  if (raw.length < (monitor ? 2 : 1)) throw new ViatomError21("format");
  const base = { family, flagsRaw: raw[0], unknownFlags: raw[0] & 254, raw };
  if (family === "er1") {
    const present = raw.length === 3;
    return {
      ...base,
      family,
      vibration: !!(raw[0] & 1),
      thresholdsPresent: present,
      threshold1: present ? raw[1] : null,
      threshold2: present ? raw[2] : null,
      thresholdUnit: null,
      layout: present ? "thresholds3" : raw.length === 1 ? "switch-only" : "unrecognized-extension",
      extension: present || raw.length === 1 ? raw.subarray(raw.length) : raw.subarray(1)
    };
  }
  if (family === "er2") {
    const present = raw.length === 5;
    return {
      ...base,
      family,
      soundOn: !!(raw[0] & 1),
      motionSettingsPresent: present,
      vector: present ? raw[1] << 24 >> 24 : null,
      motionCount: present ? raw[2] << 24 >> 24 : null,
      motionWindows: present ? new DataView(raw.buffer, raw.byteOffset, raw.byteLength).getUint16(
        3,
        true
      ) : null,
      layout: present ? "motion5" : raw.length === 1 ? "switch-only" : "unrecognized-extension",
      extension: present || raw.length === 1 ? raw.subarray(raw.length) : raw.subarray(1)
    };
  }
  return {
    ...base,
    family,
    isEuroStandard: !!(raw[0] & 1),
    logo: raw[1],
    reserved: raw.subarray(2)
  };
}
function decodeViatomMonitorMode(family, input) {
  if (!["er3", "lepod"].includes(family)) throw new ViatomError21("input");
  const raw = viatomBytes(input, 0, 4);
  if (raw.length < 1) throw new ViatomError21("format");
  let mode = 0;
  for (let i = 0; i < raw.length; i++) mode += raw[i] * 2 ** (8 * i);
  return {
    family,
    mode,
    documentedMode: mode === 0 ? "monitoring" : mode === 1 ? "surgical" : mode === 2 ? "st" : null,
    documentedPassbandHz: mode === 0 ? [0.5, 40] : mode === 1 ? [1, 20] : mode === 2 ? [0.05, 40] : null,
    raw
  };
}

// src/integrations/viatom/ecg/monitor.ts
import { ViatomError as ViatomError23 } from "./viatom-types.js";

// src/integrations/viatom/ecg/delta.ts
import { ViatomError as ViatomError22 } from "./viatom-types.js";
function createViatomDeltaDecoder(options) {
  if (!options || ![1, 4, 8].includes(options.channels))
    throw new ViatomError22("input");
  const channels = options.channels, maxFrames = viatomBound(options.maxFramesPerPush ?? 4096, 1, 65536), maxInput = viatomBound(options.maxInputBytes ?? 65536, 1, 65536), predictors = new Int16Array(channels), frame = new Int16Array(channels);
  let phase = "delta", lane = 0, mask = 0, low = 0, frames = 0, inputBytes = 0, failed = false, ended = false;
  const pending = () => phase !== "delta" || lane !== 0;
  const signed = (b) => b < 128 ? b : b - 256;
  const word2 = (n) => n << 16 >> 16;
  return {
    push(input) {
      if (failed || ended) throw new ViatomError22("closed");
      let raw;
      try {
        raw = viatomBytes(input, 0, maxInput);
      } catch (e) {
        failed = true;
        throw e;
      }
      const capacity = Math.min(
        maxFrames,
        Math.ceil(raw.length / channels) + 1
      ), out = new Int16Array(capacity * channels);
      let count = 0;
      const emit = () => {
        if (count >= maxFrames || count >= capacity)
          throw new ViatomError22("capacity");
        out.set(frame, count * channels);
        count++;
        frames++;
        lane = 0;
        phase = "delta";
      };
      const accept = (n) => {
        predictors[lane] = word2(n);
        frame[lane] = predictors[lane];
        lane++;
        if (lane === channels) emit();
        else phase = mask < 0 ? "delta" : "masked";
      };
      try {
        for (const b of raw) {
          inputBytes++;
          if (!Number.isSafeInteger(inputBytes) || !Number.isSafeInteger(frames))
            throw new ViatomError22("capacity");
          switch (phase) {
            case "mask":
              mask = b;
              phase = "masked";
              break;
            case "low":
              low = b;
              phase = "high";
              break;
            case "high":
              accept(low | signed(b) << 8);
              break;
            case "positive":
              accept(predictors[0] + 127 + b);
              break;
            case "negative":
              accept(predictors[0] - 127 - b);
              break;
            case "masked":
              if (mask & 1 << lane) {
                low = b;
                phase = "high";
              } else accept(predictors[lane] + signed(b));
              break;
            case "delta":
              if (channels === 1) {
                mask = -1;
                if (b === 128) phase = "low";
                else if (b === 127) phase = "positive";
                else if (b === 129) phase = "negative";
                else accept(predictors[0] + signed(b));
              } else if (b === 128) {
                if (lane) throw new ViatomError22("format");
                phase = "mask";
              } else {
                mask = -1;
                accept(predictors[lane] + signed(b));
              }
              break;
          }
        }
        const values = out.slice(0, count * channels), invalid = Uint8Array.from(values, (v) => v === 32767 ? 1 : 0);
        return {
          codec: "delta8-mask16-v1",
          channels,
          frames: count,
          layout: "sample-interleaved",
          values,
          invalid,
          raw
        };
      } catch (e) {
        failed = true;
        throw e;
      }
    },
    finish() {
      if (failed) throw new ViatomError22("closed");
      if (pending()) {
        failed = true;
        throw new ViatomError22("format");
      }
      ended = true;
      return { frames, inputBytes };
    },
    reset() {
      predictors.fill(0);
      frame.fill(0);
      phase = "delta";
      lane = 0;
      mask = 0;
      low = 0;
      frames = 0;
      inputBytes = 0;
      failed = false;
      ended = false;
    },
    stats: () => ({ frames, inputBytes, pending: pending(), failed, ended })
  };
}

// src/integrations/viatom/ecg/monitor.ts
var leadKeys = [
  "RA",
  "RL",
  "LA",
  "LL",
  "V1",
  "V2",
  "V3",
  "V4",
  "V5",
  "V6"
];
function decodeViatomMonitorLive(family, input, options = {}) {
  if (!["er3", "lepod"].includes(family) || !options || typeof options !== "object")
    throw new ViatomError23("input");
  const policy = snapshotMonitorPolicy(family, options);
  const er3 = family === "er3", size = er3 ? 48 : 40, header = er3 ? 6 : 10, raw = viatomBytes(input, size + header), view = new DataView(raw.buffer), u16 = (p) => view.getUint16(p, true), u32 = (p) => view.getUint32(p, true);
  const calendar = (p) => ({
    year: u16(p),
    month: raw[p + 2],
    day: raw[p + 3],
    hour: raw[p + 4],
    minute: raw[p + 5],
    second: raw[p + 6],
    interpretation: "device-local-unvalidated"
  });
  const leadOff = Object.fromEntries(leadKeys.map((k) => [k, null]));
  const params = raw.slice(0, size);
  let parameters;
  if (er3) {
    for (let i = 0; i < 8; i++)
      leadOff[leadKeys[i + 2]] = !!(raw[40] & 1 << i);
    parameters = {
      heartRate: u16(0),
      pulseRate: u16(6),
      oxygenSaturation: raw[4],
      temperatureRaw: u16(2),
      temperatureCelsius: u16(2) / 100,
      perfusionIndexRaw: raw[5],
      perfusionIndexPercent: raw[5] / 10,
      respiratoryRate: u16(8),
      batteryState: raw[10] & 3,
      batteryPercent: raw[12],
      ecgLeadInserted: !!(raw[10] & 4),
      oxygenStatus: raw[10] >>> 3 & 3,
      temperatureInserted: (raw[10] >>> 5 & 3) === 1,
      measurementStatus: raw[10] >>> 7 | (raw[11] & 1) << 1,
      recordTimeSecondsRaw: u32(13),
      startCalendar: calendar(17),
      leadType: raw[24],
      leadOff,
      ecgRFlag: null,
      oxygenRFlag: null,
      raw: params
    };
  } else {
    const order = [
      "RA",
      "LA",
      "LL",
      "RL",
      "V1",
      "V2",
      "V3",
      "V4",
      "V5",
      "V6"
    ];
    for (let i = 0; i < 10; i++)
      leadOff[order[i]] = !!(raw[22 + (i >>> 3)] & 1 << (i & 7));
    parameters = {
      heartRate: u16(24),
      pulseRate: u16(30),
      oxygenSaturation: raw[29],
      temperatureRaw: u16(37),
      temperatureCelsius: u16(37) / 100,
      perfusionIndexRaw: raw[32],
      perfusionIndexPercent: raw[32] / 10,
      respiratoryRate: raw[27],
      batteryState: raw[12],
      batteryPercent: raw[13],
      ecgLeadInserted: raw[20] === 1,
      oxygenStatus: raw[28],
      temperatureInserted: raw[36] === 1,
      measurementStatus: raw[0],
      recordTimeSecondsRaw: u32(8),
      startCalendar: calendar(1),
      leadType: raw[21],
      leadOff,
      ecgRFlag: !!(raw[26] & 1),
      oxygenRFlag: !!(raw[33] & 1),
      raw: params
    };
  }
  const channels = parameters.leadType === 0 ? 8 : parameters.leadType >= 1 && parameters.leadType <= 7 ? 4 : null, compressed = raw.slice(size + header), firstIndexRaw = u32(size + (er3 ? 0 : 4)), declaredLengthRaw = u16(size + (er3 ? 4 : 8)), samplingRateCode = er3 ? null : raw[size] & 15, compressionType = er3 ? null : raw[size] >>> 4;
  let decoded = null;
  const wave3 = policy.wave ?? "preserve";
  if (wave3 !== "preserve") {
    if (channels === null) throw new ViatomError23("unsupported");
    if (!er3 && wave3.expectedCompressionType !== compressionType)
      throw new ViatomError23("unsupported");
    const calibration = wave3.calibration ?? "native-counts";
    if (declaredLengthRaw === 0 !== (compressed.length === 0))
      throw new ViatomError23("format");
    const decoder = createViatomDeltaDecoder({
      channels,
      maxFramesPerPush: wave3.maxFrames
    }), block = decoder.push(compressed);
    decoder.finish();
    const channelLabels = channels === 8 ? ["V6", "I", "II", "V1", "V2", "V3", "V4", "V5"] : ["native0", "I", "II", "native3"], scale = calibration === "native-counts" ? null : calibration === "documented-0.00244" ? 244e-5 : 0.00244140625, channelMillivoltsPerCount = channelLabels.map(
      (label) => label.startsWith("native") ? null : scale
    ), millivolts = scale === null ? null : Float64Array.from(
      block.values,
      (v, i) => block.invalid[i] || channelMillivoltsPerCount[i % channels] === null ? NaN : v * scale
    );
    decoded = {
      ...block,
      channelLabels,
      calibration,
      channelMillivoltsPerCount,
      millivolts
    };
  }
  return {
    family,
    profile: er3 ? "er3-48byte-parameters-v1" : "lepod-40byte-parameters-v1",
    parameters: er3 ? {
      ...parameters,
      flags10: raw[10],
      flags11: raw[11],
      leadOffByte40: raw[40],
      leadSerialBytes: raw.slice(25, 40)
    } : {
      ...parameters,
      leadOffBytes22To23: raw.slice(22, 24),
      ecgFlags26: raw[26],
      oxygenFlags33: raw[33]
    },
    wave: {
      firstIndexRaw,
      declaredLengthRaw,
      predictorChannels: channels,
      samplingRateCode,
      compressionType,
      documentedNominalRateHz: 250,
      compressed,
      raw: raw.slice(size),
      decoded
    },
    raw
  };
}

// src/integrations/viatom/ecg/client.ts
function createViatomEcg(input) {
  if (!input || !["er1", "er2", "er3", "lepod"].includes(input.family) || typeof input.expectedDeviceId !== "string" || !input.expectedDeviceId.length || input.expectedDeviceId.length > 256 || [input.device, input.openLink].filter(Boolean).length !== 1 || input.expectedSerial !== void 0 && (typeof input.expectedSerial !== "string" || !input.expectedSerial.length || input.expectedSerial.length > 18) || input.expectedBranch !== void 0 && (typeof input.expectedBranch !== "string" || !/^[\x20-\x7e]{8}$/.test(input.expectedBranch)) || input.expectedFirmware !== void 0 && (!Array.isArray(input.expectedFirmware) || input.expectedFirmware.length !== 4 || [...input.expectedFirmware].some(
    (v) => !Number.isInteger(v) || v < 0 || v > 255
  )))
    throw new ViatomError24("input");
  const monitor = input.family === "er3" || input.family === "lepod";
  if (monitor && (!input.expectedBranch || !input.expectedFirmware))
    throw new ViatomError24("input");
  if (monitor ? input.calibration !== void 0 : input.decode !== void 0)
    throw new ViatomError24("input");
  const decode = monitor ? snapshotMonitorPolicy(input.family, input.decode) : void 0;
  const o = {
    ...input,
    family: input.family,
    expectedFirmware: input.expectedFirmware ? [...input.expectedFirmware] : void 0,
    source: createSource({
      ...input.source,
      deviceId: input.expectedDeviceId
    })
  }, calibration = monitor ? null : o.calibration ?? "native-counts";
  if (!monitor) viatomEcgGain(calibration);
  let polls = 0, readyDone = false, info, infoResponse, closing;
  const session = createViatomRequestSession({
    ...o,
    responseStatus: 1,
    accessRequiredStatus: 242,
    initialSequence: o.family === "er2" ? 1 : 0,
    initialize: async (exchange2) => {
      pin(await exchange2(225));
      readyDone = true;
    }
  });
  const { ready, operation } = session, exchange = (command, body) => session.exchange(
    command,
    body,
    o.family === "er2" && command >= 242 && command <= 244 ? 0 : void 0
  );
  const transfer = createViatomFileTransfer(session, o.source, o.family, {
    exchange
  });
  const close = () => closing ??= session.close().then((r) => ({
    ...r,
    nativeAcquisitionStopped: false,
    fileReadClosed: transfer.fileReadClosed()
  }));
  const pin = (frame) => {
    const next = decodeViatomEcgInfo(o.family, frame.payload);
    if (o.expectedSerial !== void 0 && next.serial !== o.expectedSerial || o.expectedBranch !== void 0 && new TextDecoder().decode(next.branchBytes) !== o.expectedBranch || o.expectedFirmware && next.firmware.some((v, i) => v !== o.expectedFirmware[i]))
      throw new ViatomError24("ownership");
    info = next;
    infoResponse = frame;
    return structuredClone(next);
  };
  return Object.freeze({
    ready,
    get closed() {
      return session.closed;
    },
    metadata() {
      if (!readyDone) throw new ViatomError24("closed");
      return {
        family: o.family,
        deviceId: o.expectedDeviceId,
        info: structuredClone(info),
        infoResponse: structuredClone(infoResponse),
        calibration,
        sampleRateHz: monitor ? null : 125,
        documentedNominalRateHz: monitor ? 250 : 125,
        ...decode ? { decode: structuredClone(decode) } : {},
        mode: "readonly-demand"
      };
    },
    close,
    stats: () => ({ ...session.stats(), polls }),
    getInfo: () => operation(async () => pin(await exchange(225))),
    getConfig: () => operation(async () => {
      const frame = await exchange(monitor ? 9 : 0), data = decodeViatomEcgConfig(
        o.family,
        frame.payload,
        o.maxPayloadBytes
      );
      return {
        ...frame,
        data,
        source: o.source,
        clock: { kind: "utc-ms", timeMs: frame.receivedTimeMs },
        clockBasis: "host-receipt"
      };
    }),
    ...o.family === "er1" ? {
      getAxis: () => operation(async () => {
        const frame = await exchange(9), data = decodeViatomEr1Axis(frame.payload);
        return {
          kind: "ecg-axis",
          source: o.source,
          family: "er1",
          index: polls++,
          data,
          frame,
          clock: {
            kind: "utc-ms",
            timeMs: frame.receivedTimeMs
          },
          clockBasis: "host-receipt"
        };
      })
    } : {},
    ...monitor ? {
      getMode: () => operation(async () => {
        const raw = await exchange(0);
        const data = decodeViatomMonitorMode(
          o.family,
          raw.payload
        );
        return {
          ...data,
          raw,
          source: o.source,
          clock: { kind: "utc-ms", timeMs: raw.receivedTimeMs },
          clockBasis: "host-receipt"
        };
      })
    } : {
      listFiles: () => operation(async () => {
        const raw = await exchange(241);
        return {
          source: o.source,
          family: o.family,
          files: decodeViatomFileList("oxy2", raw.payload),
          raw
        };
      })
    },
    readFile: (name, options) => transfer.readFile(name, options),
    read: () => operation(async () => {
      const frame = await exchange(
        o.family === "er3" ? 6 : 3,
        o.family === "er1" ? Uint8Array.of(125) : void 0
      );
      return {
        kind: "ecg-live",
        source: o.source,
        index: polls++,
        data: monitor ? decodeViatomMonitorLive(
          o.family,
          frame.payload,
          decode
        ) : decodeViatomEcgLive(
          o.family,
          frame.payload,
          calibration
        ),
        frame,
        clock: { kind: "utc-ms", timeMs: frame.receivedTimeMs },
        clockBasis: "host-receipt"
      };
    })
  });
}

// src/integrations/viatom/ecg/device-core.ts
import { ViatomError as ViatomError25 } from "./viatom-types.js";
function viatomEcgLiveDevice(mapping2, input, connect) {
  const monitor = input.family === "er3" || input.family === "lepod";
  if (!mapping2 || !Object.keys(mapping2).length || Object.entries(mapping2).some(
    ([k, v]) => ![
      "ecg",
      "heartRate",
      "activity",
      "profile",
      ...input.family === "er1" ? ["accelerometer"] : [],
      ...monitor ? ["oxygenSaturation", "temperature", "respiration"] : []
    ].includes(k) || v !== true
  ))
    throw new ViatomError25("input");
  const source = createSource({
    ...input.source,
    deviceId: input.expectedDeviceId
  }), o = {
    ...input,
    source,
    expectedFirmware: input.expectedFirmware ? [...input.expectedFirmware] : void 0,
    ...monitor ? {
      decode: snapshotMonitorPolicy(
        input.family,
        input.decode
      )
    } : {}
  };
  const routes = Object.fromEntries(
    Object.keys(mapping2).map((k) => [
      k,
      {
        read: async (c) => {
          if (k === "profile")
            return { kind: "ecg-profile", source, profile: c.metadata() };
          if (k === "accelerometer" && "getAxis" in c && typeof c.getAxis === "function") {
            const r = await c.getAxis();
            return r.data.values.length ? r : null;
          }
          return c.read();
        },
        select: (r) => {
          if (k === "profile")
            return r.kind === "ecg-profile" ? r.profile : void 0;
          if (k === "accelerometer")
            return r.kind === "ecg-axis" ? r.data : void 0;
          if (r.kind !== "ecg-live") return;
          if (k === "ecg")
            return "values" in r.data.wave ? r.data.wave.values.length ? r.data.wave : void 0 : r.data.wave;
          if (k === "heartRate")
            return {
              values: Uint16Array.of(r.data.parameters.heartRate),
              invalid: Uint8Array.of(
                r.data.parameters.heartRate === 0 || r.data.parameters.heartRate === 65535 ? 1 : 0
              ),
              unit: "bpm",
              clockBasis: "host-receipt"
            };
          const p = r.data.parameters;
          if (k === "oxygenSaturation" && "oxygenSaturation" in p)
            return {
              values: Uint8Array.of(p.oxygenSaturation),
              unit: "%",
              sensorStatus: p.oxygenStatus,
              clockBasis: "host-receipt"
            };
          if (k === "temperature" && "temperatureRaw" in p)
            return {
              values: Float64Array.of(p.temperatureCelsius),
              rawValues: Uint16Array.of(p.temperatureRaw),
              unit: "degC",
              present: p.temperatureInserted,
              clockBasis: "host-receipt"
            };
          if (k === "respiration" && "respiratoryRate" in p)
            return {
              values: Uint16Array.of(p.respiratoryRate),
              unit: "breaths/min",
              clockBasis: "host-receipt"
            };
          return r;
        }
      }
    ])
  );
  return pullDevice({
    id: `viatom:${o.family}`,
    transport: source.transport,
    routes,
    connect: (_input, signal) => connect(o, signal)
  });
}

// src/integrations/viatom/ecg/device.ts
function viatomEcgDevice(mapping2, input) {
  return viatomEcgLiveDevice(
    mapping2,
    input,
    (prepared, signal) => createViatomEcg({ ...prepared, signal })
  );
}

// src/integrations/viatom/ecg/recording.ts
import { ViatomError as ViatomError26 } from "./viatom-types.js";
function openViatomEcgRecording(input, options) {
  if (!options || !["er1", "er2"].includes(options.family) || options.profile !== "er1-er2-10-20-v1" || options.checksum !== "preserve")
    throw new ViatomError26("input");
  const o = { ...options }, version = viatomBound(o.expectedVersion, 0, 255), magic = viatomBound(o.expectedMagic, 0, 4294967295), maxBytes = viatomBound(o.maxBytes ?? 4194304, 31, 67108864), maxSamples = viatomBound(o.maxSamples ?? 1e6, 1, 8e6), calibration = o.calibration ?? "native-counts", scale = viatomEcgGain(calibration);
  let bytes = viatomBytes(input, 31, maxBytes);
  const view = new DataView(bytes.buffer), end = bytes.length - 20;
  if (bytes[0] !== version || view.getUint32(bytes.length - 4, true) !== magic)
    throw new ViatomError26("unsupported");
  const preflight = createViatomDeltaDecoder({ channels: 1, maxFramesPerPush: 4096 });
  let samples = 0;
  for (let offset2 = 10; offset2 < end; offset2 += 4096) {
    samples += preflight.push(bytes.subarray(offset2, Math.min(end, offset2 + 4096))).frames;
    if (samples > maxSamples) throw new ViatomError26("capacity");
  }
  preflight.finish();
  const header = {
    family: o.family,
    profile: o.profile,
    fileVersion: version,
    recordingTimeSeconds: view.getUint32(end, true),
    dataCrc: view.getUint16(end + 4, true),
    magic,
    integrity: "unverified",
    header: bytes.slice(0, 10),
    trailer: bytes.slice(end),
    compressedBytes: end - 10,
    samples,
    sampleRateHz: 125,
    clockBasis: "sample-index",
    codec: "delta8-mask16-v1",
    calibration
  };
  let decoder = createViatomDeltaDecoder({ channels: 1, maxFramesPerPush: 4096 });
  let cursor = 0, offset = 10;
  const check = () => {
    if (!bytes || !decoder) throw new ViatomError26("closed");
  };
  return {
    get closed() {
      return bytes === void 0;
    },
    metadata() {
      check();
      return { ...header, header: header.header.slice(), trailer: header.trailer.slice() };
    },
    bytes() {
      check();
      return bytes.slice();
    },
    readBlock(count = 256) {
      check();
      count = Math.min(viatomBound(count, 1, 65536), samples - cursor);
      const start = cursor, compressedOffset = offset - 10, values = new Int16Array(count), invalid = new Uint8Array(count);
      let written = 0;
      while (written < count) {
        const next = Math.min(end, offset + Math.min(4096, count - written)), block = decoder.push(bytes.subarray(offset, next));
        offset = next;
        values.set(block.values, written);
        invalid.set(block.invalid, written);
        written += block.frames;
      }
      cursor += count;
      const done = cursor === samples;
      if (done) decoder.finish();
      return {
        family: o.family,
        start,
        count,
        done,
        compressedOffset,
        nextCompressedOffset: offset - 10,
        wave: {
          values,
          invalid,
          unit: "native-count",
          sampleRateHz: 125,
          calibration,
          scaleMillivoltsPerCount: scale,
          millivolts: scale === null ? null : Float64Array.from(values, (v, i) => invalid[i] ? NaN : v * scale),
          raw: bytes.slice(10 + compressedOffset, offset)
        }
      };
    },
    close() {
      bytes = void 0;
      decoder = void 0;
      return { forced: false };
    }
  };
}

// src/integrations/viatom/ecg/recording-device.ts
import { ViatomError as ViatomError27 } from "./viatom-types.js";
function viatomEcgRecordingDevice(mapping2, input) {
  if (!mapping2 || !Object.keys(mapping2).length || Object.entries(mapping2).some(([k, v]) => !["ecg", "profile"].includes(k) || v !== true) || !input || typeof input.open !== "function")
    throw new ViatomError27("input");
  const o = { ...input, source: createSource(input.source) }, batch = viatomBound(o.batchSamples ?? 256, 1, 65536);
  const routes = Object.fromEntries(Object.keys(mapping2).map((k) => [k, {
    read: async (c) => k === "profile" ? { kind: "ecg-recording-profile", source: o.source, metadata: c.metadata() } : c.read(),
    select: (r) => k === "profile" ? r.metadata : r.kind === "ecg-recording" && r.block.count ? r.block.wave : void 0
  }]));
  return pullDevice({
    id: `viatom:ecg-recording:${o.family}`,
    transport: o.source.transport,
    routes,
    connect: async (_input, signal) => {
      const bytes = await o.open(signal);
      if (signal.aborted) throw new ViatomError27("aborted");
      const reader = openViatomEcgRecording(bytes, o);
      return {
        get closed() {
          return reader.closed;
        },
        metadata: () => reader.metadata(),
        bytes: () => reader.bytes(),
        readBlock: (count) => reader.readBlock(count),
        close: () => reader.close(),
        read: async () => ({ kind: "ecg-recording", source: o.source, metadata: reader.metadata(), block: reader.readBlock(batch) })
      };
    },
    isDone: (r) => r.kind === "ecg-recording" && r.block.done
  });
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

// src/integrations/viatom/ecg/logs.ts
import { ViatomError as ViatomError28 } from "./viatom-types.js";
function diagnosis(result) {
  const status2 = result === 0 ? "regular" : result === 4294967295 ? "poor-signal" : result === 4294967294 ? "short-recording" : result === 4294967293 ? "moving" : "flags";
  return {
    status: status2,
    isRegular: status2 === "regular",
    isPoorSignal: status2 === "poor-signal",
    isLessThan30s: status2 === "short-recording",
    isMoving: status2 === "moving",
    ...viatomEcgDiagnosisFlags(result, status2 === "flags")
  };
}
function openViatomEcgLog(input, options) {
  if (!options || !["er1-hr-3byte-v1", "er2-analysis-32byte-v1"].includes(options.profile) || options.checksum !== "preserve")
    throw new ViatomError28("input");
  const hr = options.profile === "er1-hr-3byte-v1";
  if (options.family !== (hr ? "er1" : "er2") || !hr && options.expectedMagic !== void 0)
    throw new ViatomError28("input");
  const o = { ...options }, version = viatomBound(o.expectedVersion, 0, 255), magic = hr ? viatomBound(o.expectedMagic, 0, 4294967295) : null, headerBytes = hr ? 10 : 80, trailerBytes = hr ? 20 : 0, stride = hr ? 3 : 32, maxBytes = viatomBound(
    o.maxBytes ?? 4194304,
    headerBytes + trailerBytes,
    67108864
  ), maxRecords = viatomBound(o.maxRecords ?? 1e6, 1, 8e6);
  let bytes = viatomBytes(
    input,
    headerBytes + trailerBytes,
    maxBytes
  );
  const bodyBytes = bytes.length - headerBytes - trailerBytes;
  if (bodyBytes % stride) throw new ViatomError28("format");
  const records = bodyBytes / stride, view = new DataView(bytes.buffer), end = bytes.length - trailerBytes;
  if (records > maxRecords) throw new ViatomError28("capacity");
  if (bytes[0] !== version || hr && view.getUint32(bytes.length - 4, true) !== magic)
    throw new ViatomError28("unsupported");
  const header = {
    profile: o.profile,
    family: o.family,
    fileVersion: version,
    records,
    stride,
    header: bytes.slice(0, headerBytes),
    trailer: bytes.slice(end),
    recordingTimeSeconds: view.getUint32(hr ? end : 10, true),
    magic,
    integrity: "unverified",
    clockBasis: "record-index",
    sampleRateHz: null
  };
  let cursor = 0;
  const check = () => {
    if (!bytes) throw new ViatomError28("closed");
  };
  return {
    get closed() {
      return !bytes;
    },
    metadata() {
      check();
      return {
        ...header,
        header: header.header.slice(),
        trailer: header.trailer.slice()
      };
    },
    bytes() {
      check();
      return bytes.slice();
    },
    readBlock(count = 256) {
      check();
      count = Math.min(viatomBound(count, 1, 4096), records - cursor);
      const start = cursor, raw = bytes.slice(
        headerBytes + start * stride,
        headerBytes + (start + count) * stride
      ), d = new DataView(raw.buffer), rows = [];
      for (let i = 0; i < count; i++) {
        const p = i * stride, record = raw.subarray(p, p + stride);
        if (hr)
          rows.push({
            profile: "er1-hr-3byte-v1",
            heartRate: raw[p],
            motion: raw[p + 1],
            vibration: (raw[p + 2] & 128) !== 0,
            flagsRaw: raw[p + 2],
            raw: record
          });
        else {
          const result = d.getUint32(p, true);
          rows.push({
            profile: "er2-analysis-32byte-v1",
            result,
            diagnosis: diagnosis(result),
            heartRate: d.getUint16(p + 4, true),
            qrsRaw: d.getUint16(p + 6, true),
            pvcsRaw: d.getUint16(p + 8, true),
            qtcRaw: d.getUint16(p + 10, true),
            stRaw: d.getInt16(p + 12, true),
            raw: record
          });
        }
      }
      cursor += count;
      return {
        profile: o.profile,
        start,
        count,
        done: cursor === records,
        records: rows,
        raw
      };
    },
    close() {
      bytes = void 0;
      return { forced: false };
    }
  };
}

// src/integrations/viatom/ecg/log-device.ts
import { ViatomError as ViatomError29 } from "./viatom-types.js";
function viatomEcgLogDevice(mapping2, input) {
  const hr = input?.profile === "er1-hr-3byte-v1";
  if (!mapping2 || !Object.keys(mapping2).length || Object.entries(mapping2).some(([k, v]) => !["heartRate", "events", "profile", ...hr ? ["activity"] : []].includes(k) || v !== true) || !input || typeof input.open !== "function")
    throw new ViatomError29("input");
  const o = { ...input, source: createSource(input.source) }, batch = viatomBound(o.batchRecords ?? 256, 1, 4096);
  const routes = Object.fromEntries(Object.keys(mapping2).map((k) => [k, {
    read: async (c) => k === "profile" ? { kind: "ecg-log-profile", source: o.source, metadata: c.metadata() } : c.read(),
    select: (r) => {
      if (k === "profile") return r.metadata;
      if (r.kind !== "ecg-log") return;
      if (k === "events") return {
        data: { events: r.block.records.map((row, i) => ({
          clock: { kind: "device", value: r.block.start + i, unit: "record-index", clockId: `viatom-ecg-log:${o.source.connectionId}` },
          code: { system: `viatom/${o.profile}`, value: row.profile === "er1-hr-3byte-v1" ? row.flagsRaw : row.result },
          channel: hr ? "heart-rate" : "ecg-analysis"
        })) },
        raw: [r],
        done: r.block.done
      };
      if (!r.block.count) return;
      if (k === "activity") return r.block;
      return {
        values: hr ? Uint8Array.from(r.block.records, (row) => row.heartRate) : Uint16Array.from(r.block.records, (row) => row.heartRate),
        unit: "bpm",
        validity: "not-specified",
        clockBasis: "record-index",
        recordIndices: Uint32Array.from({ length: r.block.count }, (_, i) => r.block.start + i)
      };
    }
  }]));
  return pullDevice({
    id: `viatom:ecg-log:${o.profile}`,
    transport: o.source.transport,
    routes,
    connect: async (_input, signal) => {
      const bytes = await o.open(signal);
      if (signal.aborted) throw new ViatomError29("aborted");
      const reader = openViatomEcgLog(bytes, o);
      return {
        get closed() {
          return reader.closed;
        },
        metadata: () => reader.metadata(),
        bytes: () => reader.bytes(),
        readBlock: (count) => reader.readBlock(count),
        close: () => reader.close(),
        read: async () => ({ kind: "ecg-log", source: o.source, metadata: reader.metadata(), block: reader.readBlock(batch) })
      };
    },
    isDone: (r) => r.kind === "ecg-log" && r.block.done
  });
}

// src/integrations/viatom/pc80/codec.ts
import { ViatomError as ViatomError31 } from "./viatom-types.js";

// src/integrations/viatom/pc80/words.ts
import { ViatomError as ViatomError30 } from "./viatom-types.js";
function pc80Words(input, scale, divisor) {
  const raw = viatomBytes(input, 0, 8192);
  if (raw.length % 2 || scale !== null && (!Number.isFinite(scale) || scale <= 0))
    throw new ViatomError30("input");
  const d = new DataView(raw.buffer), n = raw.length / 2, rawWords = new Uint16Array(n), values = new Uint16Array(n), millivolts = scale === null ? null : new Float64Array(n);
  for (let i = 0; i < n; i++) {
    rawWords[i] = d.getUint16(i * 2, true);
    values[i] = rawWords[i] & 4095;
    if (millivolts)
      millivolts[i] = divisor ? (values[i] - 2048) / divisor : (values[i] - 2048) * scale;
  }
  return { rawWords, values, millivolts, raw };
}

// src/integrations/viatom/pc80/codec.ts
function viatomPc80Crc8(bytes) {
  if (!(bytes instanceof Uint8Array)) throw new ViatomError31("input");
  let crc = 0;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = crc & 1 ? crc >>> 1 ^ 140 : crc >>> 1;
  }
  return crc;
}
function encodeViatomPc80Request(command, payload = new Uint8Array()) {
  command = viatomBound(command, 0, 255);
  const body = viatomBytes(payload, 0, 255), raw = new Uint8Array(body.length + 4);
  raw.set([165, command, body.length]);
  raw.set(body, 3);
  raw[raw.length - 1] = viatomPc80Crc8(raw.subarray(0, -1));
  return raw;
}
function createViatomPc80Decoder(options = {}) {
  const maxChunk = viatomBound(options.maxChunkBytes ?? 16384, 1, 16384), maxFrames = viatomBound(options.maxFramesPerPush ?? 64, 1, 64), pending = new Uint8Array(259);
  let used = 0, need = 4, frames = 0, failed = false, ended = false;
  return {
    push(input) {
      if (failed || ended) throw new ViatomError31("closed");
      try {
        const bytes = viatomBytes(input, 0, maxChunk), out = [];
        for (const b of bytes) {
          if (!used && b !== 165) throw new ViatomError31("format");
          pending[used++] = b;
          if (used === 3) need = 4 + pending[2];
          if (used === need) {
            if (out.length === maxFrames) throw new ViatomError31("capacity");
            const raw = pending.slice(0, need);
            if (viatomPc80Crc8(raw.subarray(0, -1)) !== raw[need - 1]) throw new ViatomError31("format");
            out.push({ command: raw[1], payload: raw.slice(3, -1), raw });
            frames++;
            used = 0;
            need = 4;
          }
        }
        return out;
      } catch (e) {
        failed = true;
        throw e;
      }
    },
    finish() {
      if (failed) throw new ViatomError31("closed");
      if (used) {
        failed = true;
        throw new ViatomError31("format");
      }
      ended = true;
      return { frames };
    },
    stats() {
      return { frames, pendingBytes: used, failed, ended };
    },
    reset() {
      used = 0;
      need = 4;
      frames = 0;
      failed = false;
      ended = false;
    }
  };
}
var gain = (code) => code === 0 ? 0.5 : code === 1 || code === 2 || code === 4 ? code : null;
function wave2(input, calibration) {
  if (input.length !== 50) throw new ViatomError31("format");
  return { ...pc80Words(input, calibration === "native-counts" ? null : 1 / 330, calibration === "native-counts" ? void 0 : 330), unit: "native-count", documentedNominalRateHz: 150, calibration };
}
function decodeViatomPc80Packet(frame, options = {}) {
  if (!frame || !Number.isInteger(frame.command) || frame.command < 0 || frame.command > 255 || !options)
    throw new ViatomError31("input");
  const raw = viatomBytes(frame.payload, 0, 255), command = frame.command, calibration = options.calibration ?? "native-counts", mode = options.transferMode ?? "unknown";
  if (!["native-counts", "documented-centered-1/330"].includes(calibration) || !["unknown", "continuous", "recording"].includes(mode))
    throw new ViatomError31("input");
  const length = (n) => {
    if (raw.length !== n) throw new ViatomError31("format");
  };
  if (command === 17) {
    if (![6, 8].includes(raw.length)) throw new ViatomError31("format");
    return { kind: "info", softwareBytes: raw.slice(0, -2), hardwareBcd: raw.at(-2), algorithmBcd: raw.at(-1), serial: null, raw };
  }
  if (command === 255) {
    length(1);
    const n = raw[0];
    return { kind: "battery", levelRaw: n, quarterRange: n < 4 ? [n * 25, (n + 1) * 25] : null, raw };
  }
  if (command === 85) {
    length(14);
    return {
      kind: "transfer",
      deviceType: raw[0],
      flagsRaw: raw[1],
      filterMode: raw[1] >>> 7,
      transferMode: raw[1] & 1 ? "recording" : "continuous",
      serialBytes: raw.slice(2),
      raw
    };
  }
  if (command === 170 && mode !== "unknown") {
    if (mode === "recording") {
      if (!raw.length) throw new ViatomError31("format");
      return { kind: "record-chunk", sequence: raw[0], bytes: raw.slice(1), raw };
    }
    if (raw.length === 1) return { kind: "continuous-end", sequence: raw[0], raw };
    length(54);
    const flags = raw[53], gainCode = flags >>> 4 & 7, voltageRaw = (flags & 15) << 8 | raw[52];
    return {
      kind: "continuous",
      sequence: raw[0],
      wave: wave2(raw.subarray(1, 51), calibration),
      heartRate: raw[51],
      heartRateInvalid: raw[51] === 0,
      leadOff: (flags & 128) !== 0,
      gainCode,
      displayGain: gain(gainCode),
      flagsRaw: flags,
      voltageRaw,
      voltageVolts: voltageRaw / 1e3,
      raw
    };
  }
  if (command === 221) {
    if (raw.length < 6) throw new ViatomError31("format");
    const structureCode = raw[5] & 7, gainCode = raw[2] >>> 4 & 7, data = raw.slice(6);
    let decodedWave = null, result = null;
    if (structureCode === 0) length(6);
    else if (structureCode === 1) {
      length(56);
      decodedWave = wave2(data, calibration);
    } else if (structureCode === 2) {
      length(15);
      result = { calendarBcd: data.slice(0, 7), heartRate: data[7], resultCode: data[8], raw: data.slice() };
    }
    return {
      kind: "fast",
      sequence: raw[0],
      gainCode,
      displayGain: gain(gainCode),
      channelCode: raw[3] >>> 6,
      measureMode: raw[3] >>> 4 & 3,
      measureStage: raw[3] & 15,
      heartRate: raw[4],
      leadOff: (raw[5] & 128) !== 0,
      structureCode,
      wave: decodedWave,
      result,
      data,
      raw
    };
  }
  return { kind: "opaque", command, raw };
}

// src/integrations/viatom/pc80/device.ts
import { ViatomError as ViatomError35 } from "./viatom-types.js";

// src/integrations/viatom/pc80/native.ts
import { openCommandGatt as openCommandGatt3 } from "./command-gatt.js";
import { ViatomError as ViatomError34 } from "./viatom-types.js";
import { viatomLinkOwners as owners4 } from "./viatom-ownership.js";

// src/integrations/viatom/pc80/transfer.ts
import { ViatomError as ViatomError33 } from "./viatom-types.js";

// src/integrations/viatom/pc80/recording.ts
import { ViatomError as ViatomError32 } from "./viatom-types.js";
var viatomPc80ScpBytes = 9796;
function viatomPc80ScpCrc16(input) {
  if (!(input instanceof Uint8Array)) throw new ViatomError32("input");
  let crc = 65535;
  for (const b of input) {
    crc ^= b << 8;
    for (let bit = 0; bit < 8; bit++)
      crc = (crc & 32768 ? crc << 1 ^ 4129 : crc << 1) & 65535;
  }
  return crc;
}
var layout = [
  [0, 76],
  [1, 32],
  [2, 30],
  [3, 28],
  [6, 9024],
  [9, 600]
];
function openViatomPc80Recording(input, options) {
  if (!options || options.profile !== "pc80b-scp-fixed-9796-v1" || options.waveCodec !== "raw12le-centered2048")
    throw new ViatomError32("input");
  const policy = options.checksum ?? "require", calibration = options.calibration ?? "native-counts";
  if (!["require", "preserve"].includes(policy) || ![
    "native-counts",
    "documented-centered-1/330",
    "header-centered-nanovolts"
  ].includes(calibration))
    throw new ViatomError32("input");
  let bytes = viatomBytes(input, 9796, 9796);
  const d = new DataView(bytes.buffer), u16 = (p) => d.getUint16(p, true), u32 = (p) => d.getUint32(p, true);
  if (u32(2) !== 9796) throw new ViatomError32("format");
  const file = {
    stored: u16(0),
    calculated: viatomPc80ScpCrc16(bytes.subarray(2)),
    matches: false
  };
  file.matches = file.stored === file.calculated;
  const sections = [];
  let offset = 6;
  for (const [id, length] of layout) {
    if (u16(offset + 2) !== id || u32(offset + 4) !== length)
      throw new ViatomError32("format");
    const stored = u16(offset), calculated = viatomPc80ScpCrc16(
      bytes.subarray(offset + 2, offset + length)
    );
    sections.push({
      id,
      offset,
      length,
      version: bytes[offset + 8],
      protocolVersion: bytes[offset + 9],
      reserved: bytes.slice(offset + 10, offset + 16),
      header: bytes.slice(offset, offset + 16),
      crc: { stored, calculated, matches: stored === calculated }
    });
    offset += length;
  }
  if (!bytes.subarray(16, 22).every((b, i) => b === [83, 67, 80, 69, 67, 71][i]))
    throw new ViatomError32("format");
  const directory = layout.map((row, i) => {
    const p = 22 + 10 * i, id = u16(p), length = u32(p + 2), position = u32(p + 6), section = sections[i];
    if (id !== row[0] || length !== row[1] || position !== section.offset + 1)
      throw new ViatomError32("format");
    return { id, length, position };
  });
  const s1 = sections[1].offset, s3 = sections[3].offset, s6 = sections[4].offset, s9 = sections[5].offset;
  if (bytes[s3 + 16] !== 1 || bytes[s6 + 20] !== 0 || bytes[s6 + 21] !== 0 || u16(s6 + 22) !== 9e3)
    throw new ViatomError32("unsupported");
  const amplitude = u16(s6 + 16), interval = u16(s6 + 18);
  if (!amplitude || !interval) throw new ViatomError32("format");
  const year = u16(s1 + 19), month = bytes[s1 + 21], day = bytes[s1 + 22], hour = bytes[s1 + 26], minute = bytes[s1 + 27], second = bytes[s1 + 28], date = /* @__PURE__ */ new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(hour, minute, second, 0);
  const valid = year >= 1 && year <= 9999 && month >= 1 && month <= 12 && day >= 1 && day <= 31 && hour <= 23 && minute <= 59 && second <= 59 && date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  const verified = file.matches && sections.every((s) => s.crc.matches);
  if (policy === "require" && !verified) throw new ViatomError32("format");
  const header = {
    profile: options.profile,
    bytes: 9796,
    samples: 4500,
    channels: 1,
    integrity: { policy, verified, file },
    sections,
    directory,
    calendar: { year, month, day, hour, minute, second, valid },
    amplitudeNanovoltsPerUnit: amplitude,
    sampleIntervalMicroseconds: interval,
    nominalSampleRateHz: 150,
    clockBasis: "sample-index",
    differenceCode: 0,
    bimodalCode: 0,
    leadBytes: 9e3,
    summary: {
      heartRate: u16(s9 + 19),
      gainCode: bytes[s9 + 24],
      resultCode: bytes[s9 + 28],
      filterMode: bytes[s9 + 87]
    },
    calibration
  };
  const scale = calibration === "native-counts" ? null : calibration === "documented-centered-1/330" ? 1 / 330 : amplitude / 1e6;
  let cursor = 0;
  const check = () => {
    if (!bytes) throw new ViatomError32("closed");
  };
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
    section(id) {
      check();
      const s = sections.find((s2) => s2.id === id);
      if (!s) throw new ViatomError32("input");
      return bytes.slice(s.offset, s.offset + s.length);
    },
    readBlock(count = 256) {
      check();
      count = Math.min(viatomBound(count, 1, 4096), 4500 - cursor);
      const start = cursor;
      cursor += count;
      return {
        start,
        count,
        done: cursor === 4500,
        wave: {
          ...pc80Words(
            bytes.subarray(s6 + 24 + start * 2, s6 + 24 + cursor * 2),
            scale,
            calibration === "documented-centered-1/330" ? 330 : void 0
          ),
          unit: "native-count",
          calibration,
          scaleMillivoltsPerCount: scale,
          sampleIntervalMicroseconds: interval,
          clockBasis: "sample-index"
        }
      };
    },
    close() {
      bytes = void 0;
      return { forced: false };
    }
  };
}

// src/integrations/viatom/pc80/transfer.ts
function pc80RecordingTransfer(input, ops) {
  if (!input || input.profile !== "pc80b-scp-fixed-9796-v1" || input.waveCodec !== "raw12le-centered2048" || input.checksum !== "require" || input.onChunk !== void 0 && typeof input.onChunk !== "function")
    throw new ViatomError33("input");
  const o = { ...input }, timeout = viatomBound(o.transferTimeoutMs ?? 12e4, 1, 36e5), maxChunks = viatomBound(o.maxChunks ?? 1024, 1, 65536), maxPending = viatomBound(o.maxPendingChunks ?? 8, 1, 64);
  let phase = "armed", bytes, download, receivedBytes = 0, chunks = 0, queued = 0, closed = false, transfer, timer, tail = Promise.resolve(), resolve, reject;
  const done = new Promise((a, b) => {
    resolve = a;
    reject = b;
  });
  void done.catch(() => {
  });
  const fail = (e) => {
    clearTimeout(timer);
    reject(e);
    ops.fail(e);
  };
  function queue(fn) {
    if (queued >= maxPending) throw new ViatomError33("capacity");
    queued++;
    const job = tail.then(async () => {
      ops.check();
      if (closed) throw new ViatomError33("closed");
      await fn();
    });
    tail = job.catch(fail).finally(() => {
      queued--;
    });
    void ops.track(tail);
  }
  return {
    start(frame) {
      ops.check();
      if (phase !== "armed") throw new ViatomError33("busy");
      bytes = new Uint8Array(viatomPc80ScpBytes);
      transfer = structuredClone(frame);
      phase = "receiving";
      timer = setTimeout(() => fail(new ViatomError33("deadline")), timeout);
    },
    push(frame, receivedTimeMs) {
      ops.check();
      if (phase !== "receiving" || !bytes || !frame.payload.length)
        throw new ViatomError33("format");
      const sequence = frame.payload[0], data = frame.payload.subarray(1);
      if (!data.length) {
        if (receivedBytes !== viatomPc80ScpBytes)
          throw new ViatomError33("format");
        phase = "finishing";
        const end = structuredClone(frame);
        queue(async () => {
          const reader = openViatomPc80Recording(bytes, o);
          let metadata;
          try {
            metadata = reader.metadata();
          } finally {
            reader.close();
          }
          if (!metadata.integrity.verified || metadata.integrity.policy !== "require")
            throw new ViatomError33("format");
          await ops.ack(sequence);
          ops.check();
          download = {
            bytes,
            metadata: {
              ...metadata,
              integrity: {
                ...metadata.integrity,
                verified: true,
                policy: "require"
              }
            },
            transportComplete: true,
            chunks,
            transfer,
            end
          };
          phase = "complete";
          clearTimeout(timer);
          resolve();
        });
        return;
      }
      if (chunks >= maxChunks || receivedBytes + data.length > viatomPc80ScpBytes)
        throw new ViatomError33("capacity");
      if (queued >= maxPending) throw new ViatomError33("capacity");
      const offset = receivedBytes, index = chunks;
      bytes.set(data, offset);
      receivedBytes += data.length;
      chunks++;
      const event = {
        offset,
        index,
        total: viatomPc80ScpBytes,
        sequence,
        bytes: data.slice(),
        receivedTimeMs,
        frame: structuredClone(frame)
      };
      queue(async () => {
        if (o.onChunk) await ops.bounded(() => o.onChunk(event));
        await ops.ack(sequence);
      });
    },
    progress() {
      return {
        phase,
        receivedBytes,
        chunks,
        pendingChunks: queued,
        total: viatomPc80ScpBytes
      };
    },
    async read(signal) {
      ops.check();
      if (signal?.aborted) {
        const e = new ViatomError33("aborted");
        fail(e);
        throw e;
      }
      let readTimer, abort;
      try {
        await Promise.race([
          done,
          new Promise((_, r) => {
            readTimer = setTimeout(() => {
              const e = new ViatomError33("deadline");
              fail(e);
              r(e);
            }, timeout);
            abort = () => {
              const e = new ViatomError33("aborted");
              fail(e);
              r(e);
            };
            signal?.addEventListener("abort", abort, { once: true });
          })
        ]);
        ops.check();
        if (!download) throw new ViatomError33("closed");
        return structuredClone(download);
      } finally {
        clearTimeout(readTimer);
        if (abort) signal?.removeEventListener("abort", abort);
      }
    },
    close(error) {
      if (closed) return;
      closed = true;
      clearTimeout(timer);
      if (phase !== "complete") phase = "closed";
      reject(error);
      bytes = void 0;
      download = void 0;
    }
  };
}

// src/integrations/viatom/pc80/native.ts
var viatomPc80Gatt = Object.freeze({
  service: "0000fff0-0000-1000-8000-00805f9b34fb",
  command: "0000fff2-0000-1000-8000-00805f9b34fb",
  response: "0000fff1-0000-1000-8000-00805f9b34fb",
  maxWriteBytes: 20,
  maxNotifyBytes: 16384
});
function encodeViatomPc80Time(input) {
  if (!input || typeof input !== "object") throw new ViatomError34("input");
  const c = { ...input };
  for (const [n, min, max] of [[c.year, 1, 9999], [c.month, 1, 12], [c.day, 1, 31], [c.hour, 0, 23], [c.minute, 0, 59], [c.second, 0, 59], [c.weekday, 1, 7]]) viatomBound(n, min, max);
  const d = /* @__PURE__ */ new Date(0);
  d.setUTCFullYear(c.year, c.month - 1, c.day);
  d.setUTCHours(c.hour, c.minute, c.second, 0);
  if (d.getUTCFullYear() !== c.year || d.getUTCMonth() !== c.month - 1 || d.getUTCDate() !== c.day || d.getUTCDay() + 1 !== c.weekday) throw new ViatomError34("input");
  return Uint8Array.of(c.second, c.minute, c.hour, c.day, c.month, c.year & 255, c.year >>> 8, c.weekday);
}
function createViatomPc80(input) {
  if (!input || input.session !== "native" || input.profile !== "pc80b-150hz-v1" || typeof input.expectedDeviceId !== "string" || !input.expectedDeviceId || input.expectedDeviceId.length > 256 || [input.device, input.openLink].filter(Boolean).length !== 1 || input.heartbeatMs !== void 0 && input.heartbeatMs !== false && input.heartbeatMs !== 1e3 || input.timeSync !== void 0 && typeof input.timeSync !== "function") throw new ViatomError34("input");
  const infoPin = viatomBytes(input.expectedInfoBytes, 6, 8), serialPin = viatomBytes(input.expectedSerialBytes, 12, 12);
  if (![6, 8].includes(infoPin.length)) throw new ViatomError34("input");
  const o = { ...input, source: createSource({ ...input.source, deviceId: input.expectedDeviceId }) }, deviceType = viatomBound(o.expectedDeviceType, 0, 255), filter = o.expectedFilterMode === void 0 ? void 0 : viatomBound(o.expectedFilterMode, 0, 1), timeout = viatomBound(o.timeoutMs ?? 5e3, 1, 3e5), closeTimeout = viatomBound(o.closeTimeoutMs ?? 2e3, 1, 3e4), maxFrames = viatomBound(o.maxBufferedFrames ?? 8, 1, 64), maxWrites = viatomBound(o.maxPendingWrites ?? 16, 1, 64), decoder = createViatomPc80Decoder(), life = new AbortController(), pending = /* @__PURE__ */ new Set();
  if (o.signal?.aborted) throw new ViatomError34("aborted");
  let link, owned = false, closed = false, closing, failure, info = null, transfer = null, serialVerified = false, mode = "unknown", receivedFrames = 0, deliveredFrames = 0, writes = 0, transferAcks = 0, dataAcks = 0, rejectedTransfers = 0, heartbeatWrites = 0, timeWrites = 0, discardedFrames = 0, discardedPartialBytes = 0, timePending = false, heartbeat, tail = Promise.resolve();
  const queue = [];
  let request;
  const normalized = (e) => e instanceof ViatomError34 ? e : new ViatomError34("transport");
  const check = () => {
    if (closed || life.signal.aborted) throw failure ?? new ViatomError34(o.signal?.aborted ? "aborted" : "closed");
  };
  function track(p) {
    pending.add(p);
    void p.finally(() => pending.delete(p)).catch(() => {
    });
    return p;
  }
  async function bounded2(fn) {
    check();
    let timer, abort2;
    try {
      return await Promise.race([track(Promise.resolve().then(() => {
        check();
        return fn();
      })), new Promise((_, reject) => {
        timer = setTimeout(() => reject(new ViatomError34("deadline")), timeout);
        abort2 = () => reject(failure ?? new ViatomError34(o.signal?.aborted ? "aborted" : "closed"));
        life.signal.addEventListener("abort", abort2, { once: true });
      })]);
    } finally {
      clearTimeout(timer);
      if (abort2) life.signal.removeEventListener("abort", abort2);
    }
  }
  function fail(e) {
    failure ??= normalized(e);
    request?.reject(failure);
    void close();
  }
  function write(command, payload) {
    check();
    if (writes >= maxWrites) throw new ViatomError34("capacity");
    writes++;
    const raw = encodeViatomPc80Request(command, payload), job = tail.then(async () => {
      check();
      await bounded2(async () => {
        const limit = Math.min(20, link.maxWriteBytes);
        for (let p = 0; p < raw.length; p += limit) {
          check();
          await track(link.write(raw.slice(p, p + limit)));
        }
      });
      if (command === 255) heartbeatWrites++;
    });
    tail = job.catch(() => {
    });
    return job.catch((e) => {
      fail(e);
      throw normalized(e);
    }).finally(() => {
      writes--;
    });
  }
  async function exchange(command, payload) {
    check();
    if (request) throw new ViatomError34("busy");
    let resolve, reject;
    const reply = new Promise((a, b) => {
      resolve = a;
      reject = b;
    });
    void reply.catch(() => {
    });
    const slot = { command, resolve, reject };
    request = slot;
    try {
      return await bounded2(async () => {
        await write(command, payload);
        return reply;
      });
    } catch (e) {
      fail(e);
      throw failure ?? normalized(e);
    } finally {
      if (request === slot) request = void 0;
    }
  }
  const same = (a, b) => a.length === b.length && a.every((n, i) => n === b[i]);
  function publish(frame, time) {
    if (queue.length >= maxFrames) throw new ViatomError34("capacity");
    queue.push({ bytes: frame.raw.slice(), receivedTimeMs: time });
  }
  async function clockWrite(calendar) {
    check();
    if (!info || !serialVerified) throw new ViatomError34("ownership");
    const c = { ...calendar }, payload = encodeViatomPc80Time(c), raw = encodeViatomPc80Request(51, payload);
    await write(51, payload);
    timeWrites++;
    return { calendar: c, raw, acknowledgement: "transport-write-only" };
  }
  function startHeartbeat() {
    if (o.heartbeatMs !== 1e3 || heartbeat !== void 0 || mode !== "continuous") return;
    heartbeat = setInterval(() => {
      if (closed || request) return;
      void sendHeartbeat().catch(fail);
    }, 1e3);
  }
  const recording = o.recording ? pc80RecordingTransfer({ ...o.recording }, {
    check,
    fail,
    bounded: bounded2,
    track,
    ack: async (sequence) => {
      await write(170, Uint8Array.of(sequence, 0));
      dataAcks++;
    }
  }) : void 0;
  function receive(bytes) {
    if (closed) return;
    const receivedTimeMs = Date.now();
    try {
      for (const frame of decoder.push(bytes)) {
        receivedFrames++;
        const packet = decodeViatomPc80Packet(frame, { transferMode: mode });
        if (packet.kind === "info") {
          if (!same(packet.raw, infoPin)) throw new ViatomError34("ownership");
          info = structuredClone(packet);
          publish(frame, receivedTimeMs);
        } else if (packet.kind === "transfer") {
          if (!info || !same(packet.serialBytes, serialPin) || packet.deviceType !== deviceType || filter !== void 0 && packet.filterMode !== filter) throw new ViatomError34("ownership");
          if (recording && ["receiving", "finishing"].includes(recording.progress().phase)) throw new ViatomError34("busy");
          if (packet.transferMode === "recording" && !recording) {
            rejectedTransfers++;
            void write(85, Uint8Array.of(2)).then(() => fail(new ViatomError34("unsupported"))).catch(fail);
            continue;
          }
          if (packet.transferMode === "recording") {
            recording.start(frame);
            clearInterval(heartbeat);
            heartbeat = void 0;
          }
          publish(frame, receivedTimeMs);
          transfer = structuredClone(packet);
          serialVerified = true;
          mode = packet.transferMode;
          void write(85, Uint8Array.of(0)).then(() => {
            transferAcks++;
            startHeartbeat();
          }).catch(fail);
        } else if (frame.command === 51) {
          publish(frame, receivedTimeMs);
          if (!info || !serialVerified || !o.timeSync) throw new ViatomError34("access-required");
          if (timePending) throw new ViatomError34("busy");
          timePending = true;
          void bounded2(() => o.timeSync(structuredClone(frame), life.signal)).then(clockWrite).catch(fail).finally(() => {
            timePending = false;
          });
        } else if (packet.kind === "record-chunk") {
          if (!info || !serialVerified || !recording) throw new ViatomError34("ownership");
          recording.push(frame, receivedTimeMs);
        } else if (packet.kind === "continuous") {
          if (!info || !serialVerified) throw new ViatomError34("ownership");
          publish(frame, receivedTimeMs);
          void write(170, Uint8Array.of(packet.sequence, 0)).then(() => {
            dataAcks++;
          }).catch(fail);
        } else if (packet.kind === "fast" || packet.kind === "continuous-end") {
          if (!info || !serialVerified) throw new ViatomError34("ownership");
          publish(frame, receivedTimeMs);
        } else {
          if (frame.command === 170) throw new ViatomError34("ownership");
          publish(frame, receivedTimeMs);
        }
        if (request?.command === frame.command) {
          const r = request;
          request = void 0;
          r.resolve(frame);
        }
      }
    } catch (e) {
      fail(e);
    }
  }
  function close() {
    if (closing) return closing;
    closed = true;
    clearInterval(heartbeat);
    heartbeat = void 0;
    o.signal?.removeEventListener("abort", abort);
    request?.reject(failure ?? new ViatomError34(o.signal?.aborted ? "aborted" : "closed"));
    request = void 0;
    recording?.close(failure ?? new ViatomError34(o.signal?.aborted ? "aborted" : "closed"));
    discardedFrames += queue.length;
    discardedPartialBytes = decoder.stats().pendingBytes;
    queue.length = 0;
    closing = new Promise((resolve) => {
      let done = false;
      const finish = (forced, linkClosed) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve({ forced, linkClosed, nativeAcquisitionStopped: false });
      }, timer = setTimeout(() => {
        life.abort();
        finish(true, false);
      }, closeTimeout);
      void Promise.resolve().then(async () => {
        life.abort();
        let forced = false, linkClosed = false;
        if (owned && link) {
          try {
            const r = await link.close();
            forced = r.forced;
            linkClosed = !forced && link.closed;
          } catch {
            forced = true;
          }
        }
        await Promise.allSettled([...pending]);
        if (owned && link && !linkClosed) forced = true;
        if (!done && owned && linkClosed) owners4.delete(link);
        finish(forced, linkClosed);
      }).catch(() => finish(true, false));
    });
    return closing;
  }
  const abort = () => {
    void close();
  };
  o.signal?.addEventListener("abort", abort, { once: true });
  const ready = (async () => {
    link = await bounded2(async () => {
      const candidate = await (o.openLink ? o.openLink(life.signal, fail) : openCommandGatt3({ device: o.device, expectedDeviceId: o.expectedDeviceId, protocol: viatomPc80Gatt, Error: ViatomError34 }, life.signal, fail));
      if (closed) {
        if (!owners4.has(candidate)) await candidate.close();
        throw new ViatomError34("closed");
      }
      return candidate;
    });
    if (!link || link.closed || owners4.has(link)) throw new ViatomError34("ownership");
    owners4.add(link);
    owned = true;
    if (link.id !== o.expectedDeviceId) throw new ViatomError34("ownership");
    viatomBound(link.maxWriteBytes, 1, 512);
    await bounded2(() => link.ready);
    await bounded2(() => link.subscribe(receive));
    await exchange(17, new Uint8Array(6));
    check();
  })().catch((e) => {
    fail(e);
    throw failure ?? normalized(e);
  });
  void ready.catch(() => {
  });
  async function getInfo() {
    await ready;
    const frame = await exchange(17, new Uint8Array(6));
    return decodeViatomPc80Packet(frame);
  }
  async function sendHeartbeat() {
    await ready;
    const frame = await exchange(255, Uint8Array.of(0));
    return decodeViatomPc80Packet(frame);
  }
  return {
    id: o.expectedDeviceId,
    ready,
    get closed() {
      return closed || !!link?.closed;
    },
    async read(signal) {
      await ready;
      check();
      if (signal.aborted) throw new ViatomError34("aborted");
      const next = queue.shift();
      if (next) deliveredFrames++;
      return next ?? null;
    },
    getInfo,
    sendHeartbeat,
    async syncTime(calendar) {
      await ready;
      return clockWrite(calendar);
    },
    async readRecording(options = {}) {
      await ready;
      check();
      if (!recording) throw new ViatomError34("access-required");
      return recording.read(options.signal);
    },
    nativeMetadata() {
      return structuredClone({ profile: o.profile, deviceId: o.expectedDeviceId, info, transfer, infoVerified: info !== null, serialVerified, transferMode: mode, recording: recording?.progress() ?? null, heartbeatEnabled: heartbeat !== void 0, nativeAckOwner: "health-codec", readyScope: "info-verified", failureCode: failure?.code ?? null });
    },
    nativeStats() {
      return {
        receivedFrames,
        deliveredFrames,
        bufferedFrames: queue.length,
        pendingBytes: decoder.stats().pendingBytes,
        pendingWrites: writes,
        transferAcks,
        dataAcks,
        rejectedTransfers,
        heartbeatWrites,
        timeWrites,
        discardedFrames,
        discardedPartialBytes
      };
    },
    close
  };
}

// src/integrations/viatom/pc80/device.ts
import { viatomLinkOwners as owners5 } from "./viatom-ownership.js";
function viatomPc80Device(mapping2, input) {
  const nativeInput = input?.session === "native";
  if (!mapping2 || !Object.keys(mapping2).length || Object.entries(mapping2).some(([k, v]) => !["ecg", "heartRate", "events", "profile"].includes(k) || v !== true) || !input || input.profile !== "pc80b-150hz-v1" || !nativeInput && typeof input.open !== "function" || input.session !== void 0 && !nativeInput || typeof input.expectedDeviceId !== "string" || !input.expectedDeviceId || input.expectedDeviceId.length > 256)
    throw new ViatomError35("input");
  const o = {
    ...input,
    source: createSource({ ...input.source, deviceId: input.expectedDeviceId }),
    ...nativeInput ? { expectedInfoBytes: viatomBytes(input.expectedInfoBytes, 6, 8), expectedSerialBytes: viatomBytes(input.expectedSerialBytes, 12, 12), recording: input.recording ? { ...input.recording } : void 0 } : {}
  }, maxChunk = viatomBound(o.maxChunkBytes ?? 16384, 1, 16384), maxChunks = viatomBound(o.maxChunksPerRead ?? 64, 1, 1024), initialMode = ("initialTransferMode" in o ? o.initialTransferMode : void 0) ?? "unknown", calibration = o.calibration ?? "native-counts", closeTimeout = viatomBound(o.closeTimeoutMs ?? 2e3, 1, 3e4);
  if (!["unknown", "continuous", "recording"].includes(initialMode) || !["native-counts", "documented-centered-1/330"].includes(calibration)) throw new ViatomError35("input");
  const routes = Object.fromEntries(Object.keys(mapping2).map((k) => [k, {
    read: async (c) => k === "profile" ? { kind: "pc80-profile", metadata: c.metadata() } : c.read(),
    select: (r) => {
      if ("kind" in r) return k === "profile" ? r.metadata : void 0;
      const p = r.packet;
      if (k === "ecg") return p.kind === "continuous" || p.kind === "fast" ? p.wave ?? void 0 : void 0;
      if (k === "heartRate") return p.kind === "continuous" || p.kind === "fast" ? {
        values: Uint8Array.of(p.heartRate),
        invalid: Uint8Array.of(p.heartRate === 0 ? 1 : 0),
        unit: "bpm",
        clockBasis: "host-receipt"
      } : void 0;
      if (k === "events") return { data: { events: [{ clock: r.clock, code: { system: "viatom/pc80b-command", value: r.frame.command }, channel: p.kind }] }, raw: [r], done: p.kind === "continuous-end" };
      return;
    }
  }]));
  return pullDevice({
    id: "viatom:pc80b-150hz-v1",
    transport: o.source.transport,
    routes,
    connect: async (_input, signal) => {
      let native;
      let feed;
      if (nativeInput) {
        native = createViatomPc80({ ...o, signal });
        feed = native;
        try {
          await native.ready;
        } catch (e) {
          await native.close();
          throw e;
        }
      } else feed = await o.open(signal);
      if (!feed || typeof feed !== "object" || typeof feed.read !== "function" || typeof feed.close !== "function" || typeof feed.closed !== "boolean") throw new ViatomError35("input");
      if (owners5.has(feed)) throw new ViatomError35("ownership");
      if (feed.closed || feed.id !== o.expectedDeviceId) throw new ViatomError35("ownership");
      owners5.add(feed);
      const decoder = createViatomPc80Decoder({ maxChunkBytes: maxChunk });
      let closing, closed = false, busy = false, index = 0, mode = initialMode, info = null, transfer = null, discardedFrames = 0, discardedPartialBytes = 0;
      const queue = [];
      const pending = /* @__PURE__ */ new Set();
      const check = () => {
        if (closed || feed.closed || signal.aborted) throw new ViatomError35(signal.aborted ? "aborted" : "closed");
      };
      const close = () => {
        if (closing) return closing;
        closed = true;
        discardedFrames += queue.length;
        discardedPartialBytes = decoder.stats().pendingBytes;
        queue.length = 0;
        signal.removeEventListener("abort", abort);
        closing = new Promise((resolve) => {
          let done = false;
          const finish = (forced) => {
            if (done) return;
            done = true;
            clearTimeout(timer);
            resolve({ forced });
          }, timer = setTimeout(() => finish(true), closeTimeout);
          void Promise.resolve().then(async () => {
            const receipt = await feed.close();
            if (!receipt || receipt.forced !== false || !feed.closed) {
              finish(true);
              return;
            }
            await Promise.allSettled([...pending]);
            if (!done) owners5.delete(feed);
            finish(false);
          }).catch(() => finish(true));
        });
        return closing;
      };
      const abort = () => {
        void close().catch(() => {
        });
      };
      signal.addEventListener("abort", abort, { once: true });
      if (signal.aborted) {
        await close();
        throw new ViatomError35("aborted");
      }
      return {
        get closed() {
          return closed || feed.closed;
        },
        metadata() {
          check();
          const n = native?.nativeMetadata() ?? null;
          return structuredClone({ profile: o.profile, deviceId: o.expectedDeviceId, info: n?.info ?? info, transfer: n?.transfer ?? transfer, transferMode: n?.transferMode ?? mode, sampleRateHz: null, documentedNominalRateHz: 150, nativeAckOwner: n ? "health-codec" : "host-provider", nativeSession: n });
        },
        stats() {
          return { readings: index, pendingFrames: queue.length, pendingBytes: decoder.stats().pendingBytes, discardedFrames, discardedPartialBytes };
        },
        async read() {
          check();
          if (busy) throw new ViatomError35("busy");
          busy = true;
          try {
            let chunks = 0;
            while (!queue.length) {
              if (++chunks > maxChunks) throw new ViatomError35("capacity");
              const reading = Promise.resolve().then(() => feed.read(signal));
              pending.add(reading);
              let chunk;
              try {
                chunk = await reading;
              } finally {
                pending.delete(reading);
              }
              check();
              if (chunk === null) return null;
              if (!chunk || !Number.isFinite(chunk.receivedTimeMs) || chunk.receivedTimeMs < 0) throw new ViatomError35("format");
              for (const frame of decoder.push(chunk.bytes)) queue.push({ frame, time: chunk.receivedTimeMs });
            }
            const next = queue.shift(), packet = decodeViatomPc80Packet(next.frame, { transferMode: mode, calibration });
            if (packet.kind === "transfer") {
              transfer = structuredClone(packet);
              mode = packet.transferMode;
            }
            if (packet.kind === "info") info = structuredClone(packet);
            return { source: o.source, index: index++, frame: next.frame, packet, clock: { kind: "utc-ms", timeMs: next.time }, clockBasis: "host-receipt" };
          } catch (e) {
            void close().catch(() => {
            });
            throw e instanceof ViatomError35 ? e : new ViatomError35("transport");
          } finally {
            busy = false;
          }
        },
        close,
        ...native ? { getInfo: () => native.getInfo(), sendHeartbeat: () => native.sendHeartbeat(), syncTime: (calendar) => native.syncTime(calendar), readRecording: (options) => native.readRecording(options), nativeMetadata: () => native.nativeMetadata(), nativeStats: () => native.nativeStats() } : {}
      };
    },
    isDone: (r) => "packet" in r && r.packet.kind === "continuous-end"
  });
}

// src/integrations/viatom/pc80/recording-device.ts
import { ViatomError as ViatomError36 } from "./viatom-types.js";
function viatomPc80RecordingDevice(mapping2, input) {
  if (!mapping2 || !Object.keys(mapping2).length || Object.entries(mapping2).some(
    ([k, v]) => !["ecg", "profile"].includes(k) || v !== true
  ) || !input || typeof input.open !== "function")
    throw new ViatomError36("input");
  const o = { ...input, source: createSource(input.source) }, batch = viatomBound(o.batchSamples ?? 256, 1, 4096);
  const routes = Object.fromEntries(
    Object.keys(mapping2).map((k) => [
      k,
      {
        read: async (c) => k === "profile" ? {
          kind: "pc80-recording-profile",
          source: o.source,
          metadata: c.metadata()
        } : c.read(),
        select: (r) => k === "profile" ? r.metadata : r.kind === "pc80-recording" && r.block.count ? r.block.wave : void 0
      }
    ])
  );
  return pullDevice({
    id: "viatom:pc80-recording",
    transport: o.source.transport,
    routes,
    connect: async (_input, signal) => {
      const bytes = await o.open(signal);
      if (signal.aborted) throw new ViatomError36("aborted");
      const r = openViatomPc80Recording(bytes, o);
      return {
        get closed() {
          return r.closed;
        },
        metadata: () => r.metadata(),
        bytes: () => r.bytes(),
        section: (id) => r.section(id),
        readBlock: (n) => r.readBlock(n),
        close: () => r.close(),
        read: async () => ({
          kind: "pc80-recording",
          source: o.source,
          metadata: r.metadata(),
          block: r.readBlock(batch)
        })
      };
    },
    isDone: (r) => r.kind === "pc80-recording" && r.block.done
  });
}

// src/integrations/viatom/checkme-le/logs.ts
import { ViatomError as ViatomError37 } from "./viatom-types.js";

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

// src/integrations/viatom/checkme-le/logs.ts
var strides = {
  ecg: 10,
  oximetry: 12,
  "daily-check": 17,
  temperature: 11
};
function openViatomCheckmeLeLog(input, options) {
  if (!options || options.profile !== "checkme-le-fixed-records-v1" || !Object.hasOwn(strides, options.kind) || options.checksum !== "preserve")
    throw new ViatomError37("input");
  const kind = options.kind, stride = strides[kind], max = viatomBound(options.maxBytes ?? 4194304, 0, 67108864), limit = viatomBound(options.maxRecords ?? 1e6, 0, 8e6);
  let bytes = viatomBytes(input, 0, max);
  if (bytes.length % stride) throw new ViatomError37("format");
  const records = bytes.length / stride;
  if (records > limit) throw new ViatomError37("capacity");
  const header = {
    profile: options.profile,
    kind,
    bytes: bytes.length,
    records,
    stride,
    integrity: "unverified",
    clockBasis: "record-index"
  };
  let cursor = 0;
  const check = () => {
    if (!bytes) throw new ViatomError37("closed");
  };
  return {
    get closed() {
      return !bytes;
    },
    metadata() {
      check();
      return { ...header };
    },
    bytes() {
      check();
      return bytes.slice();
    },
    readBlock(count = 256) {
      check();
      count = Math.min(viatomBound(count, 1, 4096), records - cursor);
      const start = cursor;
      cursor += count;
      const raw = bytes.slice(start * stride, cursor * stride), rows = [];
      for (let i = 0; i < count; i++) {
        const b = raw.subarray(i * stride, (i + 1) * stride), d = new DataView(b.buffer, b.byteOffset, b.length), base = { calendar: checkmeCalendar(b), raw: b };
        const row = kind === "ecg" ? {
          ...base,
          kind: "ecg",
          measureMode: b[7],
          normalCode: b[8],
          normal: b[8] === 0
        } : kind === "oximetry" ? {
          ...base,
          kind: "oximetry",
          measureMode: b[7],
          oxygenSaturation: b[8],
          heartRate: b[9],
          perfusionIndexRaw: b[10],
          perfusionIndexPercent: b[10] / 10,
          normalCode: b[11],
          normal: b[11] === 0
        } : kind === "daily-check" ? {
          ...base,
          kind: "daily-check",
          heartRate: d.getUint16(7, true),
          ecgNormalCode: b[9],
          ecgNormal: b[9] === 0,
          oxygenSaturation: b[10],
          perfusionIndexRaw: b[11],
          perfusionIndexPercent: b[11] / 10,
          oxyNormalCode: b[12],
          oxyNormal: b[12] === 0
        } : {
          ...base,
          kind: "temperature",
          temperatureCelsius: d.getFloat32(7, true),
          temperatureRawBits: d.getUint32(7, true)
        };
        rows.push(row);
      }
      return { start, count, done: cursor === records, records: rows, raw };
    },
    close() {
      bytes = void 0;
      return { forced: false };
    }
  };
}

// src/integrations/viatom/checkme-le/recording.ts
import { ViatomError as ViatomError39 } from "./viatom-types.js";

// src/integrations/viatom/checkme/ecg21.ts
import { ViatomError as ViatomError38 } from "./viatom-types.js";
function openCheckmeEcg21(input, options) {
  const calibration = options.calibration, max = viatomBound(options.maxBytes ?? 4194304, 21, 67108864), limit = viatomBound(options.maxSamples ?? 1e6, 0, 8e6);
  if (!(input instanceof Uint8Array) || typeof SharedArrayBuffer !== "undefined" && input.buffer instanceof SharedArrayBuffer) throw new ViatomError38("input");
  if (input.length < 21 || input.length > max) throw new ViatomError38("capacity");
  const preflight = new DataView(input.buffer, input.byteOffset, input.byteLength), hrBytes = preflight.getUint16(0, true), waveBytes = preflight.getUint32(2, true);
  if (hrBytes % 2 || waveBytes % 2 || input.length !== 21 + hrBytes + waveBytes)
    throw new ViatomError38("format");
  const hrSamples = hrBytes / 2, samples = waveBytes / 2;
  if (samples > limit) throw new ViatomError38("capacity");
  let bytes = viatomBytes(input, 21, max);
  const d = new DataView(bytes.buffer);
  const result = bytes[16], ordinary = result !== 255, diagnosis2 = {
    raw: result,
    status: result === 0 ? "regular" : result === 255 ? "poor-signal" : "flags",
    unknownBits: ordinary ? result & 128 : 0,
    highHeartRate: ordinary && !!(result & 1),
    lowHeartRate: ordinary && !!(result & 2),
    highQrs: ordinary && !!(result & 4),
    highSt: ordinary && !!(result & 8),
    lowSt: ordinary && !!(result & 16),
    irregular: ordinary && !!(result & 32),
    prematureBeat: ordinary && !!(result & 64)
  };
  const st = d.getInt16(8, true), header = {
    profile: options.profile,
    bytes: bytes.length,
    header: bytes.slice(0, 21),
    integrity: "unverified",
    heartRateBytes: hrBytes,
    waveBytes,
    heartRateSamples: hrSamples,
    samples,
    recordingSeconds: hrSamples,
    documentedSampleRateHz: 500,
    heartRateSampleRateHz: 1,
    clockBasis: "sample-index",
    calibration,
    summary: {
      heartRate: d.getUint16(6, true),
      stRaw: st,
      stMillivolts: st / 100,
      qrsMilliseconds: d.getUint16(10, true),
      pvcs: d.getUint16(12, true),
      qtcMilliseconds: d.getUint16(14, true),
      diagnosis: diagnosis2,
      measureMode: bytes[17],
      filterMode: bytes[18],
      qtMilliseconds: d.getUint16(19, true)
    }
  };
  let waveCursor = 0, hrCursor = 0;
  const check = () => {
    if (!bytes) throw new ViatomError38("closed");
  };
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
    readBlock(count = 256) {
      check();
      count = Math.min(viatomBound(count, 1, 4096), samples - waveCursor);
      const start = waveCursor;
      waveCursor += count;
      const offset = 21 + hrBytes, raw = bytes.slice(offset + start * 2, offset + waveCursor * 2), view = new DataView(raw.buffer), values = new Int16Array(count), millivolts = options.scale ? new Float64Array(count) : null;
      for (let i = 0; i < count; i++) {
        values[i] = view.getInt16(i * 2, true);
        if (millivolts) millivolts[i] = options.scale(values[i]);
      }
      return {
        start,
        count,
        done: waveCursor === samples,
        data: {
          values,
          millivolts,
          raw,
          unit: "native-count",
          sampleRateHz: 500,
          clockBasis: "sample-index"
        }
      };
    },
    readHeartRateBlock(count = 256) {
      check();
      count = Math.min(viatomBound(count, 1, 4096), hrSamples - hrCursor);
      const start = hrCursor;
      hrCursor += count;
      const raw = bytes.slice(21 + start * 2, 21 + hrCursor * 2), view = new DataView(raw.buffer), values = new Uint16Array(count), invalid = new Uint8Array(count);
      for (let i = 0; i < count; i++) {
        values[i] = view.getUint16(i * 2, true);
        invalid[i] = values[i] === 0 ? 1 : 0;
      }
      return {
        start,
        count,
        done: hrCursor === hrSamples,
        data: {
          values,
          invalid,
          raw,
          unit: "bpm",
          sampleRateHz: 1,
          clockBasis: "sample-index"
        }
      };
    },
    close() {
      bytes = void 0;
      return { forced: false };
    }
  };
}

// src/integrations/viatom/checkme-le/recording.ts
function openViatomCheckmeLeRecording(input, options) {
  if (!options || options.profile !== "checkme-le-ecg-21-v1" || options.checksum !== "preserve") throw new ViatomError39("input");
  const calibration = options.calibration ?? "native-counts";
  if (!["native-counts", "documented-4033/3145632"].includes(calibration)) throw new ViatomError39("input");
  return openCheckmeEcg21(input, { ...options, calibration, scale: calibration === "native-counts" ? null : (n) => n * 4033 / 3145632 });
}

// src/integrations/viatom/checkme-le/device.ts
import { ViatomError as ViatomError43 } from "./viatom-types.js";

// src/integrations/viatom/checkme/acquire.ts
import { ViatomError as ViatomError41 } from "./viatom-types.js";

// src/integrations/viatom/checkme/classic.ts
import {
  openCommandGatt as openCommandGatt4
} from "./command-gatt.js";
import { ViatomError as ViatomError40, viatomGatt as viatomGatt5 } from "./viatom-types.js";
import { viatomLinkOwners as owners6 } from "./viatom-ownership.js";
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
    throw new ViatomError40("input");
  return {
    ...input,
    expectedInfo: Object.fromEntries(
      pinKeys.map((k) => [k, input.expectedInfo[k]])
    ),
    source: createSource({ ...input.source, deviceId: input.expectedDeviceId })
  };
}
function calendarText(input) {
  if (!input || typeof input !== "object") throw new ViatomError40("input");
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
    throw new ViatomError40("input");
  const pad = (n, width = 2) => String(n).padStart(width, "0");
  return {
    calendar: c,
    text: `${pad(c.year, 4)}-${pad(c.month)}-${pad(c.day)},${pad(c.hour)}:${pad(c.minute)}:${pad(c.second)}`
  };
}
function createClassicCheckme(input) {
  const pinKeys = keys(input.profile);
  const o = snapshotCheckmeClassic(input, input.profile), timeout = viatomBound(o.timeoutMs ?? 5e3, 1, 3e5), closeTimeout = viatomBound(o.closeTimeoutMs ?? 2e3, 1, 3e4), decoder = createViatomDecoder("oxy", o.maxPayloadBytes ?? 8192), life = new AbortController(), pending = /* @__PURE__ */ new Set();
  if (o.signal?.aborted) throw new ViatomError40("aborted");
  let link, owned = false, closed = false, busy = false, readyDone = false, closing, failure, info, infoResponse, fileState = "none", frames = 0, requests = 0, chunks = 0, downloads = 0, discardedPartialBytes = 0;
  let request;
  const normalize = (e) => e instanceof ViatomError40 ? e : new ViatomError40("transport");
  const check = () => {
    if (closed || life.signal.aborted)
      throw failure ?? new ViatomError40(o.signal?.aborted ? "aborted" : "closed");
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
            const e = new ViatomError40("deadline");
            fail(e);
            reject(e);
          }, timeout);
          abort2 = () => reject(
            failure ?? new ViatomError40(o.signal?.aborted ? "aborted" : "closed")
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
          throw new ViatomError40("ownership");
        if (f.status !== 0) throw new ViatomError40("device", f.status);
        request = void 0;
        r.resolve({ ...f, receivedTimeMs });
      }
    } catch (e) {
      fail(e);
    }
  }
  async function exchange(command, body = new Uint8Array(0), counter = 0) {
    check();
    if (request || decoder.bufferedBytes) throw new ViatomError40("ownership");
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
      if (decoder.bufferedBytes) throw new ViatomError40("format");
      return frame;
    } finally {
      if (request === slot) request = void 0;
    }
  }
  function pin(frame) {
    const decoded = decodeViatomInfo("oxy", frame.payload);
    if (decoded.family !== "oxy") throw new ViatomError40("format");
    const json = decoded.json;
    for (const k of pinKeys)
      if (!text(json[k]) || json[k] !== o.expectedInfo[k])
        throw new ViatomError40("ownership");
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
          throw new ViatomError40("format");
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
    failure ??= new ViatomError40("aborted");
    void close();
  };
  o.signal?.addEventListener("abort", abort, { once: true });
  const ready = (async () => {
    link = await bounded2(async () => {
      const candidate = await (o.openLink ? o.openLink(life.signal, fail) : openCommandGatt4(
        {
          device: o.device,
          expectedDeviceId: o.expectedDeviceId,
          protocol: viatomGatt5.oxy,
          Error: ViatomError40
        },
        life.signal,
        fail
      ));
      if (closed) {
        if (!owners6.has(candidate)) await candidate.close();
        throw new ViatomError40("closed");
      }
      return candidate;
    });
    if (!link || link.closed || owners6.has(link))
      throw new ViatomError40("ownership");
    owners6.add(link);
    owned = true;
    if (link.id !== o.expectedDeviceId) throw new ViatomError40("ownership");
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
    request?.reject(failure ?? new ViatomError40("closed"));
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
        if (!done && owned && linkClosed) owners6.delete(link);
        if (owned && !linkClosed) forced = true;
        finish(forced, linkClosed);
      }).catch(() => finish(true, false));
    });
    return closing;
  }
  async function operation(fn, signal) {
    check();
    if (busy) throw new ViatomError40("busy");
    busy = true;
    const cancelled = () => fail(new ViatomError40("aborted"));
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
      throw new ViatomError40("input");
    return operation(async () => {
      const timer = setTimeout(
        () => fail(new ViatomError40("deadline")),
        duration
      );
      let end;
      try {
        fileState = "possibly-open";
        const start = await exchange(3, body);
        if (start.payload.length !== 4) throw new ViatomError40("format");
        const size = new DataView(
          start.payload.buffer,
          start.payload.byteOffset,
          4
        ).getUint32(0, true);
        if (size > max) throw new ViatomError40("capacity");
        const bytes = new Uint8Array(size);
        let offset = 0, index = 0;
        while (offset < size) {
          if (index >= maxChunks) throw new ViatomError40("capacity");
          const raw = await exchange(4, void 0, index), n = raw.payload.length;
          if (!n || n > size - offset) throw new ViatomError40("format");
          bytes.set(raw.payload, offset);
          if (p.onChunk)
            await bounded2(
              () => p.onChunk({
                source: structuredClone(o.source),
                name,
                offset,
                total: size,
                index,
                requestCounter: index,
                done: offset + n === size,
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
          declaredBytes: size,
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
      if (!readyDone) throw new ViatomError40("closed");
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
        throw new ViatomError40("unsupported");
      return operation(() => exchange(32));
    }
  };
}

// src/integrations/viatom/checkme/acquire.ts
function prepareClassicAcquisition(input, maxBytes, name, profile) {
  if (!input || (input.native !== void 0 ? !input.native || input.open !== void 0 : typeof input.open !== "function"))
    throw new ViatomError41("input");
  if (input.native) encodeViatomFileName("oxy", name);
  const source = createSource({
    ...input.source,
    ...input.native ? { deviceId: input.native.expectedDeviceId } : {}
  }), native = input.native ? snapshotCheckmeClassic({ ...input.native, source }, profile) : void 0, open = input.open, download = input.native?.download ? { ...input.native.download } : {};
  return {
    source,
    async open(signal) {
      if (signal.aborted) throw new ViatomError41("aborted");
      if (!native) {
        const bytes2 = await open(signal);
        if (signal.aborted) throw new ViatomError41("aborted");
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
        throw new ViatomError41(signal.aborted ? "aborted" : "transport");
      const { bytes, ...receipt } = file;
      return {
        bytes,
        receipt: { metadata, download: receipt, close }
      };
    }
  };
}

// src/integrations/viatom/checkme-le/acquire.ts
function prepareCheckmeLeAcquisition(input, maxBytes, name) {
  return prepareClassicAcquisition(
    input,
    maxBytes,
    name,
    "checkme-le-classic-v1"
  );
}

// src/integrations/viatom/checkme-le/native.ts
import { viatomGatt as viatomGatt6, ViatomError as ViatomError42 } from "./viatom-types.js";
var names = {
  ecg: "ecg.dat",
  oximetry: "oxi.dat",
  "daily-check": "2dlc.dat",
  temperature: "temp.dat"
};
var viatomCheckmeLeGatt = viatomGatt6.oxy;
function viatomCheckmeLeLogName(kind) {
  if (!Object.hasOwn(names, kind)) throw new ViatomError42("input");
  return names[kind];
}
var snapshotCheckmeLeNative = (input) => snapshotCheckmeClassic(input, "checkme-le-classic-v1");
function createViatomCheckmeLe(input) {
  const { tools } = createClassicCheckme(snapshotCheckmeLeNative(input));
  return Object.freeze(
    Object.assign(tools, {
      async readLog(kind, options) {
        const file = await tools.readFile(
          viatomCheckmeLeLogName(kind),
          options
        ), r = openViatomCheckmeLeLog(file.bytes, {
          profile: "checkme-le-fixed-records-v1",
          kind,
          checksum: "preserve",
          maxBytes: options?.maxBytes,
          maxRecords: options?.maxRecords
        });
        try {
          return { ...file, kind, metadata: r.metadata() };
        } finally {
          r.close();
        }
      }
    })
  );
}

// src/integrations/viatom/checkme-le/device.ts
function viatomCheckmeLeLogDevice(mapping2, input) {
  const metrics2 = input?.kind === "oximetry" || input?.kind === "daily-check" ? ["heartRate", "oxygenSaturation"] : input?.kind === "temperature" ? ["temperature"] : [];
  if (!mapping2 || !Object.keys(mapping2).length || Object.entries(mapping2).some(
    ([k, v]) => !["profile", "events", ...metrics2].includes(k) || v !== true
  ) || !input)
    throw new ViatomError43("input");
  const acquire = prepareCheckmeLeAcquisition(
    input,
    input.maxBytes,
    viatomCheckmeLeLogName(input.kind)
  );
  const o = { ...input, source: acquire.source }, batch = viatomBound(o.batchRecords ?? 256, 1, 4096);
  const routes = Object.fromEntries(
    Object.keys(mapping2).map((k) => [
      k,
      {
        read: async (c) => k === "profile" ? {
          kind: "checkme-le-log-profile",
          source: o.source,
          metadata: c.metadata()
        } : c.read(),
        select: (r) => {
          if (k === "profile") return r.metadata;
          if (r.kind !== "checkme-le-log") return;
          if (k === "events")
            return {
              data: {
                events: r.block.records.map((row, i) => ({
                  clock: {
                    kind: "device",
                    value: r.block.start + i,
                    unit: "record-index",
                    clockId: `viatom-checkme-le:${o.source.connectionId}`
                  },
                  code: {
                    system: `viatom/checkme-le/${o.kind}`,
                    value: row.kind === "daily-check" ? row.ecgNormalCode : row.kind === "temperature" ? row.temperatureRawBits : row.normalCode
                  },
                  channel: row.kind
                }))
              },
              raw: [r],
              done: r.block.done
            };
          if (!r.block.count) return;
          const numbers = r.block.records.map(
            (row) => k === "temperature" && row.kind === "temperature" ? row.temperatureCelsius : row.kind === "oximetry" || row.kind === "daily-check" ? k === "heartRate" ? row.heartRate : row.oxygenSaturation : NaN
          );
          const values = k === "temperature" ? Float32Array.from(numbers) : k === "heartRate" && o.kind === "daily-check" ? Uint16Array.from(numbers) : Uint8Array.from(numbers);
          return {
            values,
            unit: k === "temperature" ? "degC" : k === "heartRate" ? "bpm" : "%",
            invalid: o.kind === "oximetry" ? Uint8Array.from(numbers, (n) => n === 0 ? 1 : 0) : null,
            validity: o.kind === "oximetry" ? "zero-invalid" : "not-specified",
            recordIndices: Uint32Array.from(
              { length: r.block.count },
              (_, i) => r.block.start + i
            ),
            calendars: r.block.records.map((row) => row.calendar),
            clockBasis: "record-index"
          };
        }
      }
    ])
  );
  return pullDevice({
    id: `viatom:checkme-le-log:${o.kind}`,
    transport: o.source.transport,
    routes,
    connect: async (_input, signal) => {
      const { bytes, receipt } = await acquire.open(signal);
      if (signal.aborted) throw new ViatomError43("aborted");
      const r = openViatomCheckmeLeLog(bytes, o);
      return {
        get closed() {
          return r.closed;
        },
        metadata: () => r.metadata(),
        acquisition: () => receipt ? structuredClone(receipt) : null,
        bytes: () => r.bytes(),
        readBlock: (n) => r.readBlock(n),
        close: () => r.close(),
        read: async () => ({
          kind: "checkme-le-log",
          source: o.source,
          metadata: r.metadata(),
          block: r.readBlock(batch)
        })
      };
    },
    isDone: (r) => r.kind === "checkme-le-log" && r.block.done
  });
}
function viatomCheckmeLeRecordingDevice(mapping2, input) {
  if (!mapping2 || !Object.keys(mapping2).length || Object.entries(mapping2).some(
    ([k, v]) => !["ecg", "heartRate", "profile"].includes(k) || v !== true
  ) || !input)
    throw new ViatomError43("input");
  const acquire = prepareCheckmeLeAcquisition(
    input,
    input.maxBytes,
    input.native?.fileName ?? ""
  );
  const o = { ...input, source: acquire.source }, batch = viatomBound(o.batchSamples ?? 256, 1, 4096);
  const routes = Object.fromEntries(
    Object.keys(mapping2).map((k) => [
      k,
      {
        readerKey: k,
        read: async (c) => k === "profile" ? {
          kind: "checkme-le-recording-profile",
          source: o.source,
          metadata: c.metadata()
        } : c.read(k),
        select: (r) => k === "profile" ? r.metadata : r.kind === "checkme-le-ecg" && k === "ecg" && r.block.count ? r.block.data : r.kind === "checkme-le-heart-rate" && k === "heartRate" && r.block.count ? r.block.data : void 0
      }
    ])
  );
  return pullDevice({
    id: "viatom:checkme-le-recording",
    transport: o.source.transport,
    routes,
    connect: async (_input, signal) => {
      const { bytes, receipt } = await acquire.open(signal);
      if (signal.aborted) throw new ViatomError43("aborted");
      const r = openViatomCheckmeLeRecording(bytes, o);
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
            throw new ViatomError43("input");
          return metric === "ecg" ? {
            kind: "checkme-le-ecg",
            source: o.source,
            metadata: r.metadata(),
            block: r.readBlock(batch)
          } : {
            kind: "checkme-le-heart-rate",
            source: o.source,
            metadata: r.metadata(),
            block: r.readHeartRateBlock(batch)
          };
        }
      };
    },
    isDone: (r) => r.kind !== "checkme-le-recording-profile" && r.block.done
  });
}

// src/integrations/viatom/checkme-pod/codec.ts
import { ViatomError as ViatomError44 } from "./viatom-types.js";
function decodeViatomCheckmePodLive(input, options) {
  if (!options || options.profile !== "checkme-pod-param20-i16-v1")
    throw new ViatomError44("input");
  const raw = viatomBytes(input, 22, 65535), d = new DataView(raw.buffer), count = d.getUint16(20, true);
  if (raw.length !== 22 + count * 2) throw new ViatomError44("format");
  const values = new Int16Array(count);
  for (let i = 0; i < count; i++) values[i] = d.getInt16(22 + 2 * i, true);
  return {
    profile: options.profile,
    raw,
    parameters: {
      heartRate: d.getUint16(0, true),
      oxygenSaturation: d.getUint16(2, true),
      perfusionIndexRaw: raw[4],
      perfusionIndexPercent: raw[4] / 10,
      temperatureRaw: d.getUint16(5, true),
      temperatureCelsius: d.getUint16(5, true) / 10,
      sensorFlagsRaw: raw[7],
      oxygenProbeState: raw[7] & 3,
      temperatureProbeState: raw[7] >>> 2 & 3,
      unknownSensorBits: raw[7] & 240,
      batteryState: raw[8],
      batteryPercent: raw[9],
      runStatus: raw[10],
      raw: raw.slice(0, 20)
    },
    wave: {
      values,
      raw: raw.slice(22),
      declaredSamples: count,
      unit: "native-count",
      sampleRateHz: 125,
      clockBasis: "sample-index-within-response"
    }
  };
}

// src/integrations/viatom/checkme-pod/logs.ts
import { ViatomError as ViatomError45 } from "./viatom-types.js";
function openViatomCheckmePodLog(input, options) {
  if (!options || options.profile !== "checkme-pod-oxit17-v1" || options.checksum !== "preserve")
    throw new ViatomError45("input");
  const max = viatomBound(options.maxBytes ?? 4194304, 0, 67108864), limit = viatomBound(options.maxRecords ?? 1e6, 0, 8e6);
  let bytes = viatomBytes(input, 0, max);
  if (bytes.length % 17) throw new ViatomError45("format");
  const count = bytes.length / 17;
  if (count > limit) throw new ViatomError45("capacity");
  let cursor = 0;
  const header = {
    profile: options.profile,
    records: count,
    bytes: bytes.length,
    stride: 17,
    integrity: "unverified",
    clockBasis: "record-index"
  };
  const check = () => {
    if (!bytes) throw new ViatomError45("closed");
  };
  return {
    get closed() {
      return !bytes;
    },
    metadata() {
      check();
      return { ...header };
    },
    bytes() {
      check();
      return bytes.slice();
    },
    readBlock(size = 256) {
      check();
      size = Math.min(viatomBound(size, 1, 4096), count - cursor);
      const start = cursor;
      cursor += size;
      const raw = bytes.slice(start * 17, cursor * 17), records = [];
      for (let i = 0; i < size; i++) {
        const b = raw.subarray(i * 17, (i + 1) * 17), d = new DataView(b.buffer, b.byteOffset, b.length), temp = d.getUint16(11, true);
        records.push({
          calendar: checkmeCalendar(b),
          leadType: b[7],
          oxygenSaturation: b[8],
          heartRate: b[9],
          perfusionIndexRaw: b[10],
          perfusionIndexPercent: b[10] / 10,
          temperatureRaw: temp,
          temperatureCelsius: temp / 10,
          raw: b
        });
      }
      return { start, count: size, done: cursor === count, records, raw };
    },
    close() {
      bytes = void 0;
      return { forced: false };
    }
  };
}

// src/integrations/viatom/checkme-pod/native.ts
import { viatomGatt as viatomGatt7, ViatomError as ViatomError46 } from "./viatom-types.js";
var viatomCheckmePodGatt = viatomGatt7.oxy;
function createViatomCheckmePod(input) {
  const driver = createClassicCheckme(
    snapshotCheckmeClassic(input, "checkme-pod-classic-v1")
  ), { tools } = driver;
  let index = 0;
  return Object.freeze(
    Object.assign(tools, {
      async read() {
        const raw = await driver.poll();
        try {
          return {
            kind: "checkme-pod-live",
            source: tools.metadata().source,
            index: index++,
            receivedTimeMs: raw.receivedTimeMs,
            raw,
            data: decodeViatomCheckmePodLive(raw.payload, {
              profile: "checkme-pod-param20-i16-v1"
            })
          };
        } catch (e) {
          await tools.close();
          throw e instanceof ViatomError46 ? e : new ViatomError46("format");
        }
      },
      async readLog(options) {
        const file = await tools.readFile("oxi_T.dat", options), r = openViatomCheckmePodLog(file.bytes, {
          profile: "checkme-pod-oxit17-v1",
          checksum: "preserve",
          maxBytes: options?.maxBytes,
          maxRecords: options?.maxRecords
        });
        try {
          return { ...file, metadata: r.metadata() };
        } finally {
          r.close();
        }
      }
    })
  );
}

// src/integrations/viatom/checkme-pod/device.ts
import { ViatomError as ViatomError47 } from "./viatom-types.js";
function viatomCheckmePodDevice(mapping2, input) {
  if (!mapping2 || !Object.keys(mapping2).length || Object.entries(mapping2).some(
    ([k, v]) => ![
      "heartRate",
      "oxygenSaturation",
      "temperature",
      "ppg",
      "events",
      "profile"
    ].includes(k) || v !== true
  ))
    throw new ViatomError47("input");
  const o = snapshotCheckmeClassic(input, "checkme-pod-classic-v1");
  const routes = Object.fromEntries(
    Object.keys(mapping2).map((k) => [
      k,
      {
        read: async (c) => k === "profile" ? { kind: "checkme-pod-profile", metadata: c.metadata() } : c.read(),
        select: (r) => {
          if (k === "profile")
            return r.kind === "checkme-pod-profile" ? r.metadata : void 0;
          if (r.kind !== "checkme-pod-live") return;
          const p = r.data.parameters;
          if (k === "ppg") return r.data.wave;
          if (k === "events")
            return {
              data: {
                events: [
                  {
                    clock: {
                      kind: "device",
                      value: r.receivedTimeMs,
                      unit: "host-receipt-ms",
                      clockId: `viatom-pod:${o.source.connectionId}:host`
                    },
                    code: {
                      system: "viatom/checkme-pod/run-status",
                      value: p.runStatus
                    },
                    channel: "device-status"
                  }
                ]
              },
              raw: [r],
              done: false
            };
          if (k === "temperature")
            return {
              values: Float64Array.of(p.temperatureCelsius),
              rawValues: Uint16Array.of(p.temperatureRaw),
              unit: "degC",
              probeState: p.temperatureProbeState,
              validity: "not-specified",
              clockBasis: "host-receipt"
            };
          const n = k === "heartRate" ? p.heartRate : p.oxygenSaturation;
          return {
            values: Uint16Array.of(n),
            invalid: Uint8Array.of(n === 0 ? 1 : 0),
            unit: k === "heartRate" ? "bpm" : "%",
            probeState: p.oxygenProbeState,
            clockBasis: "host-receipt"
          };
        }
      }
    ])
  );
  return pullDevice({
    id: "viatom:checkme-pod",
    transport: o.source.transport,
    routes,
    connect: async (_input, signal) => {
      const c = createViatomCheckmePod({ ...o, signal });
      try {
        await c.ready;
        return c;
      } catch (e) {
        await c.close();
        throw e;
      }
    }
  });
}
function viatomCheckmePodLogDevice(mapping2, input) {
  if (!mapping2 || !Object.keys(mapping2).length || Object.entries(mapping2).some(
    ([k, v]) => ![
      "heartRate",
      "oxygenSaturation",
      "temperature",
      "events",
      "profile"
    ].includes(k) || v !== true
  ) || !input)
    throw new ViatomError47("input");
  const acquire = prepareClassicAcquisition(
    input,
    input.maxBytes,
    "oxi_T.dat",
    "checkme-pod-classic-v1"
  ), o = { ...input, source: acquire.source }, batch = viatomBound(o.batchRecords ?? 256, 1, 4096);
  const routes = Object.fromEntries(
    Object.keys(mapping2).map((k) => [
      k,
      {
        read: async (c) => k === "profile" ? {
          kind: "checkme-pod-log-profile",
          source: o.source,
          metadata: c.metadata()
        } : c.read(),
        select: (r) => {
          if (k === "profile") return r.metadata;
          if (r.kind !== "checkme-pod-log") return;
          if (k === "events")
            return {
              data: {
                events: r.block.records.map((row, i) => ({
                  clock: {
                    kind: "device",
                    value: r.block.start + i,
                    unit: "record-index",
                    clockId: `viatom-pod-log:${o.source.connectionId}`
                  },
                  code: {
                    system: "viatom/checkme-pod/lead-type",
                    value: row.leadType
                  },
                  channel: "stored-check"
                }))
              },
              raw: [r],
              done: r.block.done
            };
          if (!r.block.count) return;
          const numbers = r.block.records.map(
            (row) => k === "temperature" ? row.temperatureCelsius : k === "heartRate" ? row.heartRate : row.oxygenSaturation
          );
          return {
            values: k === "temperature" ? Float64Array.from(numbers) : Uint8Array.from(numbers),
            invalid: k === "temperature" ? null : Uint8Array.from(numbers, (n) => n === 0 ? 1 : 0),
            unit: k === "temperature" ? "degC" : k === "heartRate" ? "bpm" : "%",
            recordIndices: Uint32Array.from(
              { length: r.block.count },
              (_, i) => r.block.start + i
            ),
            calendars: r.block.records.map((row) => row.calendar),
            clockBasis: "record-index"
          };
        }
      }
    ])
  );
  return pullDevice({
    id: "viatom:checkme-pod-log",
    transport: o.source.transport,
    routes,
    connect: async (_input, signal) => {
      const { bytes, receipt } = await acquire.open(signal);
      if (signal.aborted) throw new ViatomError47("aborted");
      const r = openViatomCheckmePodLog(bytes, o);
      return {
        get closed() {
          return r.closed;
        },
        metadata: () => r.metadata(),
        bytes: () => r.bytes(),
        readBlock: (n) => r.readBlock(n),
        acquisition: () => receipt ? structuredClone(receipt) : null,
        close: () => r.close(),
        read: async () => ({
          kind: "checkme-pod-log",
          source: o.source,
          metadata: r.metadata(),
          block: r.readBlock(batch)
        })
      };
    },
    isDone: (r) => r.kind === "checkme-pod-log" && r.block.done
  });
}

// src/integrations/viatom/checkme/stream-codec.ts
import { ViatomError as ViatomError48 } from "./viatom-types.js";
function decodeCheckme43(input, o) {
  const raw = viatomBytes(input, 43, 43);
  if (raw[0] !== 165 || raw[1] !== 90 || raw[2] !== 43 || o.headerByte3 !== "preserve" && raw[3] !== o.headerByte3) throw new ViatomError48("format");
  const d = new DataView(raw.buffer), ecg = new Int16Array(5), ppg = new Uint16Array(5), millivolts = o.scale === null ? null : new Float64Array(5);
  for (let i = 0; i < 5; i++) {
    ecg[i] = d.getInt16(4 + 2 * i, true);
    ppg[i] = d.getUint16(25 + 2 * i, true);
    if (millivolts)
      millivolts[i] = ecg[i] * o.scale[0] / o.scale[1] * o.scale[2];
  }
  return {
    profile: o.profile,
    headerByte3: raw[3],
    integrity: "not-established",
    raw,
    parameters: {
      heartRate: d.getUint16(14, true),
      qrsRaw: d.getUint16(16, true),
      stRaw: d.getUint16(18, true),
      pvcsRaw: d.getUint16(20, true),
      rWaveMarkCode: raw[22],
      rWaveMark: raw[22] === 1,
      ecgNote: raw[23],
      pulseRate: d.getUint16(35, true),
      oxygenSaturation: raw[37],
      perfusionIndexRaw: raw[38],
      perfusionIndexPercent: raw[38] / 10,
      pulseMarkCode: raw[39],
      pulseMark: raw[39] === 1,
      oxygenNote: raw[40],
      batteryPercent: raw[42],
      reserved: Uint8Array.of(raw[24], raw[41])
    },
    ecg: {
      values: ecg,
      millivolts,
      calibration: o.calibration,
      raw: raw.slice(4, 14),
      unit: "native-count",
      sampleRateHz: o.sampleRateHz,
      clockBasis: "sample-index-within-frame"
    },
    ppg: {
      values: ppg,
      raw: raw.slice(25, 35),
      unit: "native-count",
      sampleRateHz: o.ppgSampleRateHz,
      clockBasis: "sample-index-within-frame"
    }
  };
}
function createCheckme43Decoder(options) {
  const o = options, max = viatomBound(options.maxChunkBytes ?? 16384, 1, 65536), limit = viatomBound(options.maxFramesPerPush ?? 64, 1, 1024), buffer = new Uint8Array(43);
  let used = 0, frames = 0, failed = false;
  return {
    push(input) {
      if (failed) throw new ViatomError48("closed");
      try {
        const b = viatomBytes(input, 1, max), out = [];
        for (const byte of b) {
          buffer[used++] = byte;
          if (used === 1 && byte !== 165 || used === 2 && byte !== 90 || used === 3 && byte !== 43 || used === 4 && o.headerByte3 !== "preserve" && byte !== o.headerByte3)
            throw new ViatomError48("format");
          if (used === 43) {
            if (out.length >= limit) throw new ViatomError48("capacity");
            out.push(buffer.slice());
            frames++;
            used = 0;
          }
        }
        return out;
      } catch (e) {
        failed = true;
        throw e;
      }
    },
    finish() {
      if (failed) throw new ViatomError48("closed");
      if (used) {
        failed = true;
        throw new ViatomError48("format");
      }
      return { frames };
    },
    stats: () => ({ frames, pendingBytes: used, failed })
  };
}

// src/integrations/viatom/checkme-monitor/codec.ts
import { ViatomError as ViatomError49 } from "./viatom-types.js";
function monitorPolicy(options) {
  if (!options || options.profile !== "checkme-monitor-a55a43-v1" || options.headerByte3 !== "preserve" && (!Number.isInteger(options.headerByte3) || options.headerByte3 < 0 || options.headerByte3 > 255))
    throw new ViatomError49("input");
  const calibration = options.calibration ?? "native-counts";
  if (![
    "native-counts",
    "documented-0.0097683451362458",
    "sdk-4033/393204*1.05"
  ].includes(calibration))
    throw new ViatomError49("input");
  return {
    profile: options.profile,
    headerByte3: options.headerByte3,
    calibration
  };
}
function decodeViatomCheckmeMonitor(input, options) {
  const o = monitorPolicy(options);
  return decodeCheckme43(input, { ...o, sampleRateHz: 25, ppgSampleRateHz: 25, scale: o.calibration === "native-counts" ? null : o.calibration === "documented-0.0097683451362458" ? [0.0097683451362458, 1, 1] : [4033, 393204, 1.05] });
}
function createViatomCheckmeMonitorDecoder(options) {
  return createCheckme43Decoder({ ...options, ...monitorPolicy(options) });
}

// src/integrations/viatom/checkme/stream-native.ts
import { openCommandGatt as openCommandGatt5 } from "./command-gatt.js";
import { ViatomError as ViatomError50, viatomGatt as viatomGatt8 } from "./viatom-types.js";
import { viatomLinkOwners as owners7 } from "./viatom-ownership.js";
function createCheckme43Stream(input, kind, decode) {
  const o = input, timeout = viatomBound(o.timeoutMs ?? 5e3, 1, 3e5), closeTimeout = viatomBound(o.closeTimeoutMs ?? 2e3, 1, 3e4), max = viatomBound(o.maxBufferedFrames ?? 8, 1, 64), decoder = createCheckme43Decoder(o), life = new AbortController(), pending = /* @__PURE__ */ new Set();
  if (o.signal?.aborted) throw new ViatomError50("aborted");
  let link, owned = false, closed = false, readyDone = false, writing = false, failure, closing, received = 0, delivered = 0, writes = 0, discarded = 0, discardedPartial = 0;
  const queue = [];
  const normalize = (e) => e instanceof ViatomError50 ? e : new ViatomError50("transport"), check = () => {
    if (closed || life.signal.aborted)
      throw failure ?? new ViatomError50(o.signal?.aborted ? "aborted" : "closed");
  };
  function track(p) {
    pending.add(p);
    void p.finally(() => pending.delete(p)).catch(() => {
    });
    return p;
  }
  function fail(e) {
    failure ??= normalize(e);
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
            const e = new ViatomError50("deadline");
            fail(e);
            reject(e);
          }, timeout);
          abort2 = () => reject(
            failure ?? new ViatomError50(o.signal?.aborted ? "aborted" : "closed")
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
      const frames = decoder.push(bytes);
      received += frames.length;
      if (frames.length > max - queue.length) throw new ViatomError50("capacity");
      for (const raw of frames) queue.push({ raw, receivedTimeMs });
    } catch (e) {
      fail(e);
    }
  }
  async function writeRequest() {
    if (writing) throw new ViatomError50("busy");
    writing = true;
    try {
      check();
      const raw = Uint8Array.of(1);
      await bounded2(() => link.write(raw.slice()));
      check();
      writes++;
      return { raw, acknowledgement: "transport-write-only" };
    } catch (e) {
      fail(e);
      throw failure ?? normalize(e);
    } finally {
      writing = false;
    }
  }
  function close() {
    if (closing) return closing;
    closed = true;
    o.signal?.removeEventListener("abort", abort);
    discarded += queue.length;
    discardedPartial = decoder.stats().pendingBytes;
    queue.length = 0;
    closing = new Promise((resolve) => {
      let done = false;
      const finish = (forced, linkClosed) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve({ forced, linkClosed, nativeAcquisitionStopped: false });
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
        if (!done && owned && linkClosed) owners7.delete(link);
        if (owned && !linkClosed) forced = true;
        finish(forced, linkClosed);
      }).catch(() => finish(true, false));
    });
    return closing;
  }
  const abort = () => {
    failure ??= new ViatomError50("aborted");
    void close();
  };
  o.signal?.addEventListener("abort", abort, { once: true });
  const ready = (async () => {
    link = await bounded2(async () => {
      const candidate = await (o.openLink ? o.openLink(life.signal, fail) : openCommandGatt5(
        {
          device: o.device,
          expectedDeviceId: o.expectedDeviceId,
          protocol: viatomGatt8.oxy,
          Error: ViatomError50
        },
        life.signal,
        fail
      ));
      if (closed) {
        if (!owners7.has(candidate)) await candidate.close();
        throw new ViatomError50("closed");
      }
      return candidate;
    });
    if (!link || link.closed || owners7.has(link))
      throw new ViatomError50("ownership");
    owners7.add(link);
    owned = true;
    if (link.id !== o.expectedDeviceId) throw new ViatomError50("ownership");
    viatomBound(link.maxWriteBytes, 1, 512);
    await bounded2(() => link.ready);
    await bounded2(() => link.subscribe(receive));
    if (o.startup === "request-byte01") await writeRequest();
    check();
    readyDone = true;
  })().catch((e) => {
    fail(e);
    throw failure ?? normalize(e);
  });
  void ready.catch(() => {
  });
  return Object.freeze({
    ready,
    get closed() {
      return closed;
    },
    async read() {
      await ready;
      check();
      const next = queue.shift();
      if (!next) return null;
      try {
        const data = decode(next.raw);
        return {
          kind,
          source: structuredClone(o.source),
          index: delivered++,
          receivedTimeMs: next.receivedTimeMs,
          data
        };
      } catch (e) {
        fail(e);
        throw normalize(e);
      }
    },
    async requestStream() {
      await ready;
      check();
      return writeRequest();
    },
    metadata() {
      if (!readyDone) throw new ViatomError50("closed");
      return structuredClone({
        profile: o.profile,
        deviceId: o.expectedDeviceId,
        source: o.source,
        headerByte3: o.headerByte3,
        calibration: o.calibration,
        identity: "selected-device-only",
        frameIntegrity: "not-established",
        documentedSampleRateHz: o.sampleRateHz,
        startup: o.startup,
        readyScope: o.startup === "passive" ? "subscribed" : "request-byte01-written",
        failureCode: failure?.code ?? null
      });
    },
    stats: () => ({
      receivedFrames: received,
      deliveredFrames: delivered,
      bufferedFrames: queue.length,
      pendingBytes: decoder.stats().pendingBytes,
      requestWrites: writes,
      discardedFrames: discarded,
      discardedPartialBytes: discardedPartial
    }),
    close
  });
}

// src/integrations/viatom/checkme-monitor/native.ts
import { ViatomError as ViatomError51, viatomGatt as viatomGatt9 } from "./viatom-types.js";
var viatomCheckmeMonitorGatt = viatomGatt9.oxy;
function snapshotCheckmeMonitor(input) {
  const p = monitorPolicy(input);
  if (typeof input.expectedDeviceId !== "string" || !input.expectedDeviceId || input.expectedDeviceId.length > 256 || [input.device, input.openLink].filter(Boolean).length !== 1 || !["passive", "request-byte01"].includes(input.startup))
    throw new ViatomError51("input");
  return {
    ...input,
    ...p,
    source: createSource({ ...input.source, deviceId: input.expectedDeviceId })
  };
}
function createViatomCheckmeMonitor(input) {
  const o = snapshotCheckmeMonitor(input);
  return createCheckme43Stream({ ...o, sampleRateHz: 25 }, "checkme-monitor-live", (raw) => decodeViatomCheckmeMonitor(raw, o));
}

// src/integrations/viatom/checkme/stream-device.ts
import { ViatomError as ViatomError52 } from "./viatom-types.js";
function checkmeStreamDevice(mapping2, o) {
  if (!mapping2 || !Object.keys(mapping2).length || Object.entries(mapping2).some(([k, v]) => !["ecg", "ppg", "heartRate", "oxygenSaturation", "events", "profile"].includes(k) || v !== true)) throw new ViatomError52("input");
  const routes = Object.fromEntries(Object.keys(mapping2).map((k) => [k, {
    read: async (c) => k === "profile" ? { kind: o.profileKind, metadata: c.metadata() } : await c.read(),
    select: (r) => {
      if (k === "profile") return "metadata" in r ? r.metadata : void 0;
      if (!("data" in r)) return;
      const p = r.data.parameters;
      if (k === "ecg" || k === "ppg") return r.data[k];
      if (k === "events") return { data: { events: [["ecg", p.ecgNote, "ecg-note"], ["ppg", p.oxygenNote, "oxygen-note"]].map(([channel, value, suffix]) => ({ clock: { kind: "device", value: r.receivedTimeMs, unit: "host-receipt-ms", clockId: `${o.clockPrefix}:${o.source.connectionId}:host` }, code: { system: `${o.eventSystem}/${suffix}`, value }, channel })) }, raw: [r], done: false };
      return { values: k === "heartRate" ? Uint16Array.of(p.heartRate) : Uint8Array.of(p.oxygenSaturation), unit: k === "heartRate" ? "bpm" : "%", validity: "not-specified", clockBasis: "host-receipt" };
    }
  }]));
  return pullDevice({ id: o.id, transport: o.source.transport, routes, connect: async (_input, signal) => {
    const c = await o.connect(signal);
    try {
      await c.ready;
      return c;
    } catch (e) {
      await c.close();
      throw e;
    }
  } });
}

// src/integrations/viatom/checkme-monitor/device.ts
function viatomCheckmeMonitorDevice(mapping2, input) {
  const o = snapshotCheckmeMonitor(input);
  return checkmeStreamDevice(mapping2, { id: "viatom:checkme-monitor", eventSystem: "viatom/checkme-monitor", clockPrefix: "viatom-checkme-monitor", profileKind: "checkme-monitor-profile", source: o.source, connect: (signal) => createViatomCheckmeMonitor({ ...o, signal }) });
}

// src/integrations/viatom/checkme-pro/logs.ts
import { ViatomError as ViatomError54 } from "./viatom-types.js";

// src/integrations/viatom/checkme/recording-name.ts
import { ViatomError as ViatomError53 } from "./viatom-types.js";
var two = (n) => n < 10 ? `0${n}` : String(n);
function viatomCivilRecordingName(calendar) {
  if (!validCheckmeCalendar(calendar)) throw new ViatomError53("input");
  return `${calendar.year}${two(calendar.month)}${two(calendar.day)}${two(calendar.hour)}${two(calendar.minute)}${two(calendar.second)}`;
}

// src/integrations/viatom/checkme-pro/names.ts
function viatomCheckmeProRecordingName(calendar) {
  return viatomCivilRecordingName(calendar);
}

// src/integrations/viatom/checkme-pro/logs.ts
var layouts = {
  users: [27, "usr.dat"],
  ecg: [10, "ecg.dat"],
  oximetry: [12, "oxi.dat"],
  temperature: [11, "tmp.dat"],
  sleep: [18, "slm.dat"],
  "blood-pressure": [11, "nibp.dat"],
  "daily-check": [17, "dlc.dat"],
  pedometer: [29, "ped.dat"],
  glucose: [32, "glu.dat"]
};
var scoped = /* @__PURE__ */ new Set(["blood-pressure", "daily-check", "pedometer", "glucose"]);
function snapshotProSelection(selection) {
  if (!selection || !Object.hasOwn(layouts, selection.kind)) throw new ViatomError54("input");
  if (scoped.has(selection.kind)) {
    viatomBound(selection.deviceUserId, 0, 255);
    return { kind: selection.kind, deviceUserId: selection.deviceUserId };
  }
  if (selection.deviceUserId !== void 0) throw new ViatomError54("input");
  return { kind: selection.kind };
}
function viatomCheckmeProLogName(selection) {
  const s = snapshotProSelection(selection);
  return `${scoped.has(s.kind) ? s.deviceUserId : ""}${layouts[s.kind][1]}`;
}
function inspectProLog(input, options) {
  if (!options || options.profile !== "checkme-pro-fixed-records-v1" || options.checksum !== "preserve") throw new ViatomError54("input");
  const selection = snapshotProSelection(options.selection), kind = selection.kind, stride = layouts[kind][0], max = viatomBound(options.maxBytes ?? 4194304, 0, 67108864), limit = viatomBound(options.maxRecords ?? 1e6, 0, 8e6);
  if (!(input instanceof Uint8Array) || typeof SharedArrayBuffer !== "undefined" && input.buffer instanceof SharedArrayBuffer) throw new ViatomError54("input");
  if (input.length > max) throw new ViatomError54("capacity");
  if (input.length % stride) throw new ViatomError54("format");
  const records = input.length / stride;
  if (records > limit) throw new ViatomError54("capacity");
  return { profile: options.profile, selection, fileName: viatomCheckmeProLogName(selection), bytes: input.length, records, stride, integrity: "unverified", ownership: "caller-selection-not-verified", clockBasis: "record-index" };
}
function openViatomCheckmeProLog(input, options) {
  const header = inspectProLog(input, options), selection = header.selection, kind = selection.kind, { stride, records } = header;
  let bytes = viatomBytes(input, 0, header.bytes);
  let cursor = 0;
  const nameDecoder = kind === "users" ? new TextDecoder("utf-8", { ignoreBOM: true }) : void 0;
  const check = () => {
    if (!bytes) throw new ViatomError54("closed");
  };
  return {
    get closed() {
      return !bytes;
    },
    metadata() {
      check();
      return { ...header, selection: { ...selection } };
    },
    bytes() {
      check();
      return bytes.slice();
    },
    readBlock(count = 256) {
      check();
      count = Math.min(viatomBound(count, 1, 4096), records - cursor);
      const start = cursor, end = cursor + count, raw = bytes.slice(start * stride, end * stride), rows = [];
      for (let i = 0; i < count; i++) {
        const b = raw.subarray(i * stride, (i + 1) * stride), d = new DataView(b.buffer, b.byteOffset, b.length), u16 = (offset) => d.getUint16(offset, true), u32 = (offset) => d.getUint32(offset, true), base = { raw: b, calendar: kind === "users" ? void 0 : checkmeCalendar(b) };
        let row;
        switch (kind) {
          case "users": {
            const nameRaw = b.slice(1, 17), zero = nameRaw.indexOf(0), birth = new Uint8Array(7);
            birth.set(b.subarray(19, 23));
            row = {
              kind,
              raw: b,
              deviceUserId: b[0],
              nameRaw,
              name: nameDecoder.decode(nameRaw.subarray(0, zero < 0 ? 16 : zero)),
              iconCode: b[17],
              sexCode: b[18],
              birthDate: checkmeCalendar(birth),
              weightRaw: u16(23),
              weightKg: u16(23) / 10,
              heightCm: u16(25)
            };
            break;
          }
          case "ecg":
            row = { ...base, calendar: base.calendar, kind, recordingName: base.calendar.valid ? viatomCheckmeProRecordingName(base.calendar) : null, measureMode: b[7], resultCode: b[8], normal: b[8] === 0, voiceCode: b[9], voice: b[9] === 1 };
            break;
          case "oximetry":
            row = { ...base, calendar: base.calendar, kind, measureMode: b[7], oxygenSaturation: b[8], pulseRate: b[9], perfusionIndexRaw: b[10], perfusionIndexPercent: b[10] / 10, resultCode: b[11], normal: b[11] === 0 };
            break;
          case "temperature":
            row = { ...base, calendar: base.calendar, kind, measureMode: b[7], temperatureRaw: u16(8), temperatureCelsius: u16(8) / 10, resultCode: b[10], normal: b[10] === 0 };
            break;
          case "sleep":
            row = { ...base, calendar: base.calendar, kind, recordingName: base.calendar.valid ? viatomCheckmeProRecordingName(base.calendar) : null, durationRaw: u32(7), durationNativeInt: d.getInt32(7, true), lowOxygenSeconds: u16(11), lowOxygenCount: u16(13), minimumOxygenSaturation: b[15], meanOxygenSaturation: b[16], resultCode: b[17], normal: b[17] === 0 };
            break;
          case "blood-pressure":
            row = { ...base, calendar: base.calendar, kind, systolicRaw: u16(7), diastolicRaw: b[9], pulseRate: b[10] };
            break;
          case "daily-check":
            row = {
              ...base,
              calendar: base.calendar,
              kind,
              recordingName: base.calendar.valid ? viatomCheckmeProRecordingName(base.calendar) : null,
              heartRate: u16(7),
              ecgResultCode: b[9],
              ecgNormal: b[9] === 0,
              oxygenSaturation: b[10],
              perfusionIndexRaw: b[11],
              perfusionIndexPercent: b[11] / 10,
              oxygenResultCode: b[12],
              oxygenNormal: b[12] === 0,
              bloodPressureRaw: b.slice(13, 15),
              sdkBloodPressure: b[13] === 0 ? { bpi: 100, diastolic: 255, systolic: 255 } : b[13] === 255 ? { bpi: 255, diastolic: 255, systolic: 255 } : { bpi: 255, diastolic: b[13], systolic: b[14] },
              bloodPressureResultCode: b[15],
              voiceCode: b[16],
              voice: b[16] === 1
            };
            break;
          case "pedometer":
            row = { ...base, calendar: base.calendar, kind, steps: u32(7), distanceRaw: u32(11), distanceKm: u32(11) / 100, averageSpeedRaw: u32(15), averageSpeedKmPerSecond: u32(15) / 10, energyRaw: u32(19), energyKcal: u32(19) / 100, fatRaw: u16(23), fatGrams: u16(23) / 100, durationSeconds: u16(25), reserved: b.slice(27, 29) };
            break;
          case "glucose":
            row = { ...base, calendar: base.calendar, kind, glucoseMgDl: u16(7), reserved: b.slice(9, 32) };
            break;
          default:
            throw new ViatomError54("input");
        }
        rows.push(row);
      }
      cursor = end;
      return { start, count, done: cursor === records, records: rows, raw };
    },
    close() {
      bytes = void 0;
      return { forced: false };
    }
  };
}

// src/integrations/viatom/checkme-pro/device.ts
import { ViatomError as ViatomError55 } from "./viatom-types.js";
var metrics = { users: [], ecg: [], oximetry: ["heartRate", "oxygenSaturation"], "daily-check": ["heartRate", "oxygenSaturation"], temperature: ["temperature"], sleep: ["sleep"], "blood-pressure": ["bloodPressure", "heartRate"], pedometer: ["steps", "activity"], glucose: ["glucose"] };
function viatomCheckmeProLogDevice(mapping2, input) {
  if (!input || input.profile !== "checkme-pro-fixed-records-v1" || input.checksum !== "preserve") throw new ViatomError55("input");
  const selection = snapshotProSelection(input.selection), allowed = ["profile", "events", ...metrics[selection.kind]];
  if (!mapping2 || !Object.keys(mapping2).length || Object.entries(mapping2).some(([k, v]) => !allowed.includes(k) || v !== true)) throw new ViatomError55("input");
  const acquire = prepareClassicAcquisition(input, input.maxBytes, viatomCheckmeProLogName(selection), "checkme-pro-classic-v1");
  const o = { ...input, selection, source: acquire.source }, batch = viatomBound(o.batchRecords ?? 256, 1, 4096);
  viatomBound(o.maxBytes ?? 4194304, 0, 67108864);
  viatomBound(o.maxRecords ?? 1e6, 0, 8e6);
  const routes = Object.fromEntries(Object.keys(mapping2).map((k) => [k, {
    read: async (c) => k === "profile" ? { kind: "checkme-pro-log-profile", source: o.source, metadata: c.metadata() } : c.read(),
    select: (r) => {
      if (k === "profile") return r.metadata;
      if (r.kind !== "checkme-pro-log") return;
      if (k === "events") return { data: { events: r.block.records.map((row, i) => ({ clock: { kind: "device", value: r.block.start + i, unit: "record-index", clockId: `viatom-checkme-pro:${o.source.connectionId}` }, code: { system: `viatom/checkme-pro/${selection.kind}`, value: "resultCode" in row ? row.resultCode : row.kind }, channel: row.kind })) }, raw: [r], done: r.block.done };
      if (!r.block.count) return;
      return { metric: k, records: r.block.records, recordIndices: Uint32Array.from({ length: r.block.count }, (_, i) => r.block.start + i), clockBasis: "record-index", validity: "not-specified" };
    }
  }]));
  return pullDevice({
    id: `viatom:checkme-pro-log:${selection.kind}`,
    transport: o.source.transport,
    routes,
    connect: async (_input, signal) => {
      if (signal.aborted) throw new ViatomError55("aborted");
      const { bytes, receipt } = await acquire.open(signal);
      if (signal.aborted) throw new ViatomError55("aborted");
      const r = openViatomCheckmeProLog(bytes, o);
      return { get closed() {
        return r.closed;
      }, metadata: () => r.metadata(), acquisition: () => receipt ? structuredClone(receipt) : null, bytes: () => r.bytes(), readBlock: (n) => r.readBlock(n), close: () => r.close(), read: async () => ({ kind: "checkme-pro-log", source: o.source, metadata: r.metadata(), block: r.readBlock(batch) }) };
    },
    isDone: (r) => r.kind === "checkme-pro-log" && r.block.done
  });
}

// src/integrations/viatom/checkme-pro/native.ts
import { viatomGatt as viatomGatt10 } from "./viatom-types.js";
var viatomCheckmeProGatt = viatomGatt10.oxy;
function createViatomCheckmePro(input) {
  const { tools } = createClassicCheckme(snapshotCheckmeClassic(input, "checkme-pro-classic-v1"));
  return Object.freeze(Object.assign(tools, {
    async readLog(selection, options = {}) {
      const s = snapshotProSelection(selection), p = { ...options };
      viatomBound(p.maxRecords ?? 1e6, 0, 8e6);
      const file = await tools.readFile(viatomCheckmeProLogName(s), p), metadata = inspectProLog(file.bytes, {
        profile: "checkme-pro-fixed-records-v1",
        selection: s,
        checksum: "preserve",
        maxBytes: p.maxBytes,
        maxRecords: p.maxRecords
      });
      return { ...file, selection: { ...s }, metadata };
    }
  }));
}

// src/integrations/viatom/checkme-pro/live-codec.ts
import { ViatomError as ViatomError56 } from "./viatom-types.js";
function proLivePolicy(o) {
  if (!o || o.profile !== "checkme-pro-live-a55a43-v1" || o.headerByte3 !== "preserve" && (!Number.isInteger(o.headerByte3) || o.headerByte3 < 0 || o.headerByte3 > 255)) throw new ViatomError56("input");
  const calibration = o.calibration ?? "native-counts";
  if (!["native-counts", "documented-0.010769600512711", "sdk-4033/393204*1.05"].includes(calibration)) throw new ViatomError56("input");
  return { profile: o.profile, headerByte3: o.headerByte3, calibration };
}
function decodeViatomCheckmeProLive(input, options) {
  const o = proLivePolicy(options);
  return decodeCheckme43(input, { ...o, sampleRateHz: 125, ppgSampleRateHz: null, scale: o.calibration === "native-counts" ? null : o.calibration === "documented-0.010769600512711" ? [0.010769600512711, 1, 1] : [4033, 393204, 1.05] });
}
function createViatomCheckmeProLiveDecoder(options) {
  return createCheckme43Decoder({ ...options, ...proLivePolicy(options) });
}

// src/integrations/viatom/checkme-pro/live-native.ts
import { ViatomError as ViatomError57, viatomGatt as viatomGatt11 } from "./viatom-types.js";
var viatomCheckmeProLiveGatt = viatomGatt11.oxy;
function snapshotProLive(input) {
  const p = proLivePolicy(input);
  if (input.startup !== "passive" || typeof input.expectedDeviceId !== "string" || !input.expectedDeviceId || input.expectedDeviceId.length > 256 || [input.device, input.openLink].filter(Boolean).length !== 1) throw new ViatomError57("input");
  viatomBound(input.timeoutMs ?? 5e3, 1, 3e5);
  viatomBound(input.closeTimeoutMs ?? 2e3, 1, 3e4);
  viatomBound(input.maxBufferedFrames ?? 8, 1, 64);
  viatomBound(input.maxChunkBytes ?? 16384, 1, 65536);
  return { ...input, ...p, source: createSource({ ...input.source, deviceId: input.expectedDeviceId }) };
}
function createViatomCheckmeProLive(input) {
  const o = snapshotProLive(input), c = createCheckme43Stream({ ...o, sampleRateHz: 125 }, "checkme-pro-live", (raw) => decodeViatomCheckmeProLive(raw, o));
  return Object.freeze({ ready: c.ready, get closed() {
    return c.closed;
  }, read: () => c.read(), metadata: () => ({ ...c.metadata(), startup: "passive", readyScope: "subscribed", controls: "not-established" }), stats: () => c.stats(), close: () => c.close() });
}

// src/integrations/viatom/checkme-pro/live-device.ts
function viatomCheckmeProLiveDevice(mapping2, input) {
  const o = snapshotProLive(input);
  return checkmeStreamDevice(mapping2, { id: "viatom:checkme-pro-live", eventSystem: "viatom/checkme-pro-live", clockPrefix: "viatom-checkme-pro-live", profileKind: "checkme-pro-live-profile", source: o.source, connect: (signal) => createViatomCheckmeProLive({ ...o, signal }) });
}

// src/integrations/viatom/checkme-pro/recording.ts
import { ViatomError as ViatomError58 } from "./viatom-types.js";
function proRecordingPolicy(options) {
  if (!options || options.profile !== "checkme-pro-ecg-21-v1" || options.checksum !== "preserve") throw new ViatomError58("input");
  const calibration = options.calibration ?? "native-counts";
  if (!["native-counts", "documented-0.0012820952991323", "sdk-4033/3145632"].includes(calibration)) throw new ViatomError58("input");
  viatomBound(options.maxBytes ?? 4194304, 21, 67108864);
  viatomBound(options.maxSamples ?? 1e6, 0, 8e6);
  return { ...options, calibration };
}
function openViatomCheckmeProRecording(input, options) {
  const o = proRecordingPolicy(options), calibration = o.calibration;
  const r = openCheckmeEcg21(input, { ...o, scale: calibration === "native-counts" ? null : calibration === "documented-0.0012820952991323" ? (n) => n * 0.0012820952991323 : (n) => n * 4033 / 3145632 });
  return {
    get closed() {
      return r.closed;
    },
    bytes: () => r.bytes(),
    close: () => r.close(),
    metadata() {
      const m = r.metadata(), s = m.summary;
      return { profile: m.profile, bytes: m.bytes, header: m.header, integrity: m.integrity, heartRateBytes: m.heartRateBytes, waveBytes: m.waveBytes, heartRateSamples: m.heartRateSamples, samples: m.samples, sdkRecordingTime: m.recordingSeconds, documentedSampleRateHz: 500, heartRateSampleRateHz: null, clockBasis: m.clockBasis, calibration: m.calibration, summary: { heartRate: s.heartRate, stRaw: s.stRaw, stScaled: s.stMillivolts, qrsRaw: s.qrsMilliseconds, pvcsRaw: s.pvcs, qtcRaw: s.qtcMilliseconds, qtRaw: s.qtMilliseconds, measureMode: s.measureMode, filterMode: s.filterMode, diagnosis: s.diagnosis } };
    },
    readBlock: (n) => r.readBlock(n),
    readHeartRateBlock(n) {
      const b = r.readHeartRateBlock(n);
      return { ...b, data: { values: b.data.values, raw: b.data.raw, unit: "bpm", sampleRateHz: null, validity: "not-specified", clockBasis: "sample-index" } };
    }
  };
}
function proSleepPolicy(options) {
  if (!options || options.profile !== "checkme-pro-sleep-2byte-v1" || options.checksum !== "preserve") throw new ViatomError58("input");
  const max = viatomBound(options.maxBytes ?? 4194304, 0, 67108864), limit = viatomBound(options.maxPoints ?? 1e6, 0, 8e6);
  return { ...options, maxBytes: max, maxPoints: limit };
}
function openViatomCheckmeProSleep(input, options) {
  const o = proSleepPolicy(options), max = o.maxBytes, limit = o.maxPoints;
  if (!(input instanceof Uint8Array) || typeof SharedArrayBuffer !== "undefined" && input.buffer instanceof SharedArrayBuffer) throw new ViatomError58("input");
  if (input.length > max) throw new ViatomError58("capacity");
  if (input.length % 2) throw new ViatomError58("format");
  const points = input.length / 2;
  if (points > limit) throw new ViatomError58("capacity");
  let bytes = viatomBytes(input, 0, max), cursor = 0;
  const check = () => {
    if (!bytes) throw new ViatomError58("closed");
  };
  return {
    get closed() {
      return !bytes;
    },
    metadata() {
      check();
      return { profile: o.profile, bytes: bytes.length, points, stride: 2, integrity: "unverified", pointIntervalSeconds: 2, sampleRateHz: 0.5, clockBasis: "point-index" };
    },
    bytes() {
      check();
      return bytes.slice();
    },
    readBlock(count = 256) {
      check();
      count = Math.min(viatomBound(count, 1, 4096), points - cursor);
      const start = cursor, end = start + count, raw = bytes.slice(start * 2, end * 2), oxygenSaturation = new Uint8Array(count), pulseRate = new Uint8Array(count);
      for (let i = 0; i < count; i++) {
        oxygenSaturation[i] = raw[2 * i];
        pulseRate[i] = raw[2 * i + 1];
      }
      cursor = end;
      return { start, count, done: end === points, data: { oxygenSaturation, pulseRate, raw, startPoint: start, pointIntervalSeconds: 2, sampleRateHz: 0.5, clockBasis: "point-index", validity: "not-specified" } };
    },
    close() {
      bytes = void 0;
      return { forced: false };
    }
  };
}

// src/integrations/viatom/checkme-pro/recording-device.ts
import { ViatomError as ViatomError59 } from "./viatom-types.js";
function mapping(value, allowed) {
  if (!value || !Object.keys(value).length || Object.entries(value).some(([k, v]) => !allowed.includes(k) || v !== true)) throw new ViatomError59("input");
}
function viatomCheckmeProRecordingDevice(selected, input) {
  mapping(selected, ["ecg", "heartRate", "profile"]);
  const policy = proRecordingPolicy(input), acquire = prepareClassicAcquisition(input, policy.maxBytes, input.native?.fileName ?? "", "checkme-pro-classic-v1"), batch = viatomBound(input.batchSamples ?? 256, 1, 4096), source = acquire.source;
  const routes = Object.fromEntries(Object.keys(selected).map((k) => [k, { readerKey: k, read: async (c) => k === "profile" ? { kind: "checkme-pro-recording-profile", source, metadata: c.metadata() } : c.read(k), select: (r) => k === "profile" ? r.metadata : r.kind === "checkme-pro-ecg" && k === "ecg" && r.block.count ? r.block.data : r.kind === "checkme-pro-heart-rate" && k === "heartRate" && r.block.count ? r.block.data : void 0 }]));
  return pullDevice({ id: "viatom:checkme-pro-recording", transport: source.transport, routes, connect: async (_input, signal) => {
    const { bytes, receipt } = await acquire.open(signal);
    if (signal.aborted) throw new ViatomError59("aborted");
    const r = openViatomCheckmeProRecording(bytes, policy);
    return { get closed() {
      return r.closed;
    }, metadata: () => r.metadata(), bytes: () => r.bytes(), readBlock: (n) => r.readBlock(n), readHeartRateBlock: (n) => r.readHeartRateBlock(n), acquisition: () => receipt ? structuredClone(receipt) : null, close: () => r.close(), read: async (metric) => {
      if (metric !== "ecg" && metric !== "heartRate") throw new ViatomError59("input");
      return metric === "ecg" ? { kind: "checkme-pro-ecg", source, metadata: r.metadata(), block: r.readBlock(batch) } : { kind: "checkme-pro-heart-rate", source, metadata: r.metadata(), block: r.readHeartRateBlock(batch) };
    } };
  }, isDone: (r) => r.kind !== "checkme-pro-recording-profile" && r.block.done });
}
function viatomCheckmeProSleepDevice(selected, input) {
  mapping(selected, ["sleep", "heartRate", "oxygenSaturation", "profile"]);
  const policy = proSleepPolicy(input), acquire = prepareClassicAcquisition(input, policy.maxBytes, input.native?.fileName ?? "", "checkme-pro-classic-v1"), batch = viatomBound(input.batchPoints ?? 256, 1, 4096), source = acquire.source;
  const routes = Object.fromEntries(Object.keys(selected).map((k) => [k, { read: async (c) => k === "profile" ? { kind: "checkme-pro-sleep-profile", source, metadata: c.metadata() } : c.read(), select: (r) => {
    if (k === "profile") return r.metadata;
    if (r.kind !== "checkme-pro-sleep-points" || !r.block.count) return;
    const p = r.block.data;
    if (k === "sleep") return p;
    return { values: k === "heartRate" ? p.pulseRate : p.oxygenSaturation, unit: k === "heartRate" ? "bpm" : "%", startPoint: p.startPoint, pointIntervalSeconds: 2, sampleRateHz: 0.5, clockBasis: "point-index", validity: "not-specified" };
  } }]));
  return pullDevice({ id: "viatom:checkme-pro-sleep", transport: source.transport, routes, connect: async (_input, signal) => {
    const { bytes, receipt } = await acquire.open(signal);
    if (signal.aborted) throw new ViatomError59("aborted");
    const r = openViatomCheckmeProSleep(bytes, policy);
    return { get closed() {
      return r.closed;
    }, metadata: () => r.metadata(), bytes: () => r.bytes(), readBlock: (n) => r.readBlock(n), acquisition: () => receipt ? structuredClone(receipt) : null, close: () => r.close(), read: async () => ({ kind: "checkme-pro-sleep-points", source, metadata: r.metadata(), block: r.readBlock(batch) }) };
  }, isDone: (r) => r.kind === "checkme-pro-sleep-points" && r.block.done });
}

// src/integrations/viatom/bp2/codec.ts
import { ViatomError as ViatomError60 } from "./viatom-types.js";
var signedByte = (n) => n >= 128 ? n - 256 : n;
function bp2DecodePolicy(o) {
  if (!o || o.profile !== "bp2-sdk139-rt") throw new ViatomError60("input");
  const calibration = o.calibration ?? "native-counts";
  if (calibration !== "native-counts" && calibration !== "sdk-0.003098") throw new ViatomError60("input");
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
  if (!(input instanceof Uint8Array)) throw new ViatomError60("input");
  if (input.length !== 9) throw new ViatomError60("format");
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
  if (!(input instanceof Uint8Array)) throw new ViatomError60("input");
  if (input.length < 32 || input.length > 65535 || (input.length - 32) % 2) throw new ViatomError60("format");
  const count = (input.length - 32) / 2;
  if (count > o.max) throw new ViatomError60("capacity");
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
  if (parsed.family !== "oxy2") throw new ViatomError60("format");
  const { family: _family, fileVersion: _file, projectId: _project, ...data } = parsed;
  return { ...data, family: "bp2", headerProfile: "bp2-sdk139-info38", reserved17To19: data.raw.slice(17, 20) };
}

// src/integrations/viatom/bp2/native.ts
import { ViatomError as ViatomError61, viatomGatt as viatomGatt12 } from "./viatom-types.js";
var viatomBp2Gatt = viatomGatt12.oxy;
function snapshotBp2Native(input) {
  bp2DecodePolicy(input);
  const p = input.expectedInfo;
  if (typeof input.expectedDeviceId !== "string" || !input.expectedDeviceId || input.expectedDeviceId.length > 256 || [input.device, input.openLink].filter(Boolean).length !== 1 || input.openLink !== void 0 && typeof input.openLink !== "function" || !p || typeof p.serial !== "string" || !/^[\x20-\x7e]{1,18}$/.test(p.serial) || typeof p.branch !== "string" || !/^[\x20-\x7e]{8}$/.test(p.branch) || !Array.isArray(p.firmware) || p.firmware.length !== 4 || [...p.firmware].some((n) => !Number.isInteger(n) || n < 0 || n > 255) || !["echo-request", "preserve"].includes(input.responseCounter)) throw new ViatomError61("input");
  viatomBound(p.deviceType, 0, 65535);
  viatomBound(input.responseStatus, 0, 255);
  viatomBound(input.timeoutMs ?? 5e3, 1, 3e5);
  viatomBound(input.closeTimeoutMs ?? 2e3, 1, 3e4);
  viatomBound(input.maxPayloadBytes ?? 8192, 1, 65535);
  viatomBound(input.writePauseMs ?? 0, 0, 1e3);
  return { ...input, source: createSource({ ...input.source, deviceId: input.expectedDeviceId }), expectedInfo: { serial: p.serial, branch: p.branch, firmware: [p.firmware[0], p.firmware[1], p.firmware[2], p.firmware[3]], deviceType: p.deviceType } };
}
function createViatomBp2(input) {
  const o = snapshotBp2Native(input);
  let info, infoResponse, readyDone = false, polls = 0, statusReads = 0, closing;
  const pin = (frame) => {
    const next = decodeViatomBp2Info(frame.payload), p = o.expectedInfo;
    if (next.serial !== p.serial || new TextDecoder().decode(next.branchBytes) !== p.branch || next.deviceType !== p.deviceType || next.firmware.some((n, i) => n !== p.firmware[i])) throw new ViatomError61("ownership");
    info = next;
    infoResponse = frame;
    return structuredClone(next);
  };
  const session = createViatomRequestSession({ ...o, family: "bp2", initialSequence: 0, initialize: async (exchange) => {
    pin(await exchange(225));
    readyDone = true;
  } });
  const transfer = createViatomFileTransfer(session, o.source, "bp2", { sizeReplyBytes: 4 });
  const clock = (frame) => ({ kind: "utc-ms", timeMs: frame.receivedTimeMs });
  return Object.freeze({
    ready: session.ready,
    get closed() {
      return session.closed;
    },
    metadata() {
      if (!readyDone) throw new ViatomError61("closed");
      return { profile: o.profile, deviceId: o.expectedDeviceId, info: structuredClone(info), infoResponse: structuredClone(infoResponse), mode: "readonly-demand", responseStatus: o.responseStatus, responseCounter: o.responseCounter, calibration: o.calibration ?? "native-counts", documentedLiveEcgRateHz: 250, automaticPolling: false };
    },
    getInfo: () => session.operation(async () => pin(await session.exchange(225))),
    getConfig: () => session.operation(() => session.exchange(0)),
    listFiles: () => session.operation(async () => {
      const raw = await session.exchange(241);
      if (raw.payload.length && raw.payload[0] > 127) throw new ViatomError61("capacity");
      return { source: o.source, files: decodeViatomFileList("oxy2", raw.payload), raw };
    }),
    readFile: (name, options) => transfer.readFile(name, options),
    getStatus: () => session.operation(async () => {
      const frame = await session.exchange(6), data = decodeViatomBp2Status(frame.payload, o);
      statusReads++;
      return { kind: "bp2-status", source: o.source, data, frame, clock: clock(frame), clockBasis: "host-receipt" };
    }),
    read: () => session.operation(async () => {
      const frame = await session.exchange(8), data = decodeViatomBp2Live(frame.payload, o);
      return { kind: "bp2-live", source: o.source, index: polls++, data, frame, clock: clock(frame), clockBasis: "host-receipt" };
    }),
    stats: () => ({ ...session.stats(), polls, statusReads }),
    close: () => closing ??= session.close().then((r) => ({ ...r, nativeAcquisitionStopped: false, fileReadClosed: transfer.fileReadClosed() }))
  });
}

// src/integrations/viatom/bp2/device.ts
import { ViatomError as ViatomError62 } from "./viatom-types.js";
function viatomBp2Device(mapping2, input) {
  if (!mapping2 || !Object.keys(mapping2).length || Object.entries(mapping2).some(([k, v]) => !["ecg", "heartRate", "bloodPressure", "events", "profile"].includes(k) || v !== true)) throw new ViatomError62("input");
  const o = snapshotBp2Native(input);
  const routes = Object.fromEntries(Object.keys(mapping2).map((k) => [k, {
    read: async (c) => k === "profile" ? { kind: "bp2-profile", profile: c.metadata() } : c.read(),
    select: (r) => {
      if (r.kind === "bp2-profile") return k === "profile" ? r.profile : void 0;
      const p = r.data.parameter;
      if (k === "ecg") return (p.kind === "ecg-measuring" || p.kind === "ecg-result") && r.data.wave.sampleCount ? r.data.wave : void 0;
      if (k === "bloodPressure") return p.kind === "bp-result" ? p : void 0;
      if (k === "heartRate") {
        if (p.kind === "opaque") return;
        const ecg = p.kind === "ecg-measuring" || p.kind === "ecg-result";
        return { values: Uint16Array.of(ecg ? p.heartRate : p.pulseRate), unit: "bpm", origin: ecg ? "ecg" : "pulse", validity: "not-specified", clockBasis: "host-receipt" };
      }
      if (k === "events") return { data: { events: [{ clock: r.clock, code: { system: "viatom/bp2-parameter", value: p.type }, channel: p.kind }] }, raw: [r] };
    }
  }]));
  return pullDevice({ id: "viatom:bp2-sdk139-rt", transport: o.source.transport, routes, connect: (_input, signal) => createViatomBp2({ ...o, signal }) });
}

// src/integrations/viatom/bp2/recording.ts
import { ViatomError as ViatomError63 } from "./viatom-types.js";
function bp2StoredPolicy(input) {
  if (!input || input.profile !== "bp2-sdk139-stored" || !["ecg", "blood-pressure"].includes(input.kind) || input.checksum !== "preserve" || !["native-counts", "sdk-0.003098"].includes(input.calibration ?? "native-counts")) throw new ViatomError63("input");
  return { ...input, expectedVersion: viatomBound(input.expectedVersion, 0, 255), calibration: input.calibration ?? "native-counts", maxBytes: viatomBound(input.maxBytes ?? 4194304, 19, 67108864), maxSamples: viatomBound(input.maxSamples ?? 2e6, 0, 8e6) };
}
function bp2Diagnosis(n) {
  const special = n >= 4294967294, flag = (mask) => !special && !!(n & mask);
  return { raw: n, sdkSignedCode: n | 0, status: n === 0 ? "regular" : n === 4294967295 ? "poor-signal" : n === 4294967294 ? "lead-off" : "flags", fastHeartRate: flag(1), slowHeartRate: flag(2), irregular: flag(4), pvcs: flag(8), heartPause: flag(16), fibrillation: flag(32), wideQrs: flag(64), prolongedQtc: flag(128), shortQtc: flag(256), unknownBits: special ? 0 : (n & 4294966784) >>> 0 };
}
function openViatomBp2Recording(input, options) {
  const o = bp2StoredPolicy(options), ecg = o.kind === "ecg", headerBytes = ecg ? 48 : 19;
  if (!(input instanceof Uint8Array)) throw new ViatomError63("input");
  if (input.length < headerBytes || ecg && (input.length - 48) % 2) throw new ViatomError63("format");
  if (input.length > o.maxBytes) throw new ViatomError63("capacity");
  const samples = ecg ? (input.length - 48) / 2 : 1;
  if (ecg && samples > o.maxSamples) throw new ViatomError63("capacity");
  const bytes = viatomBytes(input, headerBytes, o.maxBytes), d = new DataView(bytes.buffer), u16 = (at) => d.getUint16(at, true);
  if (bytes[0] !== o.expectedVersion || bytes[1] !== (ecg ? 2 : 1)) throw new ViatomError63("format");
  const bp = ecg ? void 0 : { measureModeRaw: bytes[6], measureIntervalRaw: u16(7), uploadFlagsRaw: bytes[9], uploaded: !!(bytes[9] & 1), taskId: bytes[9] >>> 1, statusCodeRaw: bytes[10], systolicRaw: u16(11), diastolicRaw: u16(13), meanRaw: u16(15), pulseRate: bytes[17], resultCodeRaw: bytes[18], sdkArrhythmia: bytes[18] === 1, pressureUnit: "native", raw: bytes.slice(0, 19) };
  const summary = bp ?? { uploadFlagsRaw: bytes[9], uploaded: !!(bytes[9] & 1), recordingSecondsRaw: d.getUint32(10, true), sdkRecordingSeconds: d.getInt32(10, true), resultRaw: d.getUint32(16, true), diagnosis: bp2Diagnosis(d.getUint32(16, true)), heartRate: u16(20), qrsRaw: u16(22), pvcsRaw: u16(24), qtcRaw: u16(26), cableCodeRaw: bytes[28], connectedCable: bytes[28] === 1 };
  const metadata = { profile: o.profile, kind: o.kind, version: bytes[0], fileType: bytes[1], measurementTimeRawSeconds: d.getUint32(2, true), clockBasis: "device-local-seconds", integrity: "unverified", bytes: bytes.length, samples, sampleRateHz: ecg ? 125 : null, header: bytes.slice(0, headerBytes), unparsedBytes: ecg ? 0 : bytes.length - 19, summary };
  let closed = false, position = 0, hrRead = false;
  const check = () => {
    if (closed) throw new ViatomError63("closed");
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
      return bytes.slice();
    },
    readBlock(requested = 256) {
      check();
      const n = viatomBound(requested, 1, 4096), start = position, count = Math.min(n, samples - position);
      position += count;
      if (!ecg) return { start, count, done: position === samples, data: structuredClone(bp) };
      const raw = bytes.slice(48 + start * 2, 48 + (start + count) * 2), v = new DataView(raw.buffer), values = new Int16Array(count), millivolts = o.calibration === "sdk-0.003098" ? new Float64Array(count) : null;
      for (let i = 0; i < count; i++) {
        values[i] = v.getInt16(i * 2, true);
        if (millivolts) millivolts[i] = values[i] * 3098e-6;
      }
      const data = { values, unit: "native-count", sampleRateHz: 125, startSample: start, millivolts, calibration: o.calibration, validity: "not-specified", clockBasis: "sample-index", raw };
      return { start, count, done: position === samples, data };
    },
    readHeartRateBlock() {
      check();
      const count = hrRead ? 0 : 1, start = hrRead ? 1 : 0;
      hrRead = true;
      const value = ecg ? summary.heartRate : bp.pulseRate;
      return { start, count, done: true, data: { values: count ? Uint16Array.of(value) : new Uint16Array(), unit: "bpm", sampleRateHz: null, origin: "recording-summary", validity: "not-specified", clockBasis: "record-index" } };
    },
    close() {
      closed = true;
    }
  };
}

// src/integrations/viatom/bp2/recording-device.ts
import { ViatomError as ViatomError64 } from "./viatom-types.js";
function viatomBp2RecordingDevice(mapping2, input) {
  const policy = bp2StoredPolicy(input), metric = policy.kind === "ecg" ? "ecg" : "bloodPressure", batch = viatomBound(input.batchSamples ?? 256, 1, 4096);
  if (!mapping2 || !Object.keys(mapping2).length || Object.entries(mapping2).some(([k, v]) => ![metric, "heartRate", "profile"].includes(k) || v !== true) || (input.native !== void 0 ? !input.native || input.open !== void 0 : typeof input.open !== "function")) throw new ViatomError64("input");
  const source = createSource({ ...input.source, ...input.native ? { deviceId: input.native.expectedDeviceId } : {} }), open = input.open, native = input.native ? snapshotBp2Native({ ...input.native, source }) : void 0, fileName = input.native?.fileName, download = { ...input.native?.download };
  if (native) {
    encodeViatomFileName("oxy2", fileName);
    viatomBound(download.maxBytes ?? 4194304, 1, 67108864);
    viatomBound(download.maxChunks ?? 8192, 1, 65536);
    viatomBound(download.timeoutMs ?? 12e4, 1, 36e5);
    if (download.onChunk !== void 0 && typeof download.onChunk !== "function") throw new ViatomError64("input");
  }
  const routes = Object.fromEntries(Object.keys(mapping2).map((k) => [k, {
    readerKey: k === "profile" ? "metadata" : k === "heartRate" ? "summary-heart-rate" : "recording-data",
    read: async (c) => k === "profile" ? { kind: "bp2-recording-profile", source, metadata: c.metadata() } : c.read(k),
    select: (r) => k === "profile" ? r.metadata : r.kind === "bp2-recording-data" && k === metric && r.block.count ? r.block.data : r.kind === "bp2-recording-heart-rate" && k === "heartRate" && r.block.count ? r.block.data : void 0
  }]));
  return pullDevice({
    id: `viatom:bp2-stored-${policy.kind}`,
    transport: source.transport,
    routes,
    connect: async (_input, signal) => {
      let bytes, receipt = null;
      if (signal.aborted) throw new ViatomError64("aborted");
      if (native) {
        const client = createViatomBp2({ ...native, signal });
        let file, metadata, failed = false, error;
        try {
          await client.ready;
          file = await client.readFile(fileName, { ...download, maxBytes: Math.min(download.maxBytes ?? 4194304, policy.maxBytes), signal });
          metadata = client.metadata();
        } catch (e) {
          failed = true;
          error = e;
        }
        const close = await client.close();
        if (failed) throw error;
        if (close.forced || !close.linkClosed || close.fileReadClosed !== true) throw new ViatomError64("transport");
        const { bytes: body, ...details } = file;
        bytes = body;
        receipt = { metadata, download: details, close };
      } else bytes = await open(signal);
      if (signal.aborted) throw new ViatomError64("aborted");
      const reader = openViatomBp2Recording(bytes, policy);
      return {
        get closed() {
          return reader.closed;
        },
        metadata: () => reader.metadata(),
        bytes: () => reader.bytes(),
        readBlock: (n) => reader.readBlock(n),
        readHeartRateBlock: () => reader.readHeartRateBlock(),
        close: () => reader.close(),
        acquisition: () => receipt ? structuredClone(receipt) : null,
        read: async (key) => {
          if (key !== metric && key !== "heartRate") throw new ViatomError64("input");
          return key === "heartRate" ? { kind: "bp2-recording-heart-rate", source, metadata: reader.metadata(), block: reader.readHeartRateBlock() } : { kind: "bp2-recording-data", source, metadata: reader.metadata(), block: reader.readBlock(batch) };
        }
      };
    },
    isDone: (r) => r.kind !== "bp2-recording-profile" && r.block.done
  });
}

// src/local/viatom.ts
export * from "./viatom/bp2w.js";
export * from "./viatom/lpbp2w.js";
export * from "./viatom/airbp.js";
export * from "./viatom/bp3.js";
export * from "./viatom/bpm188.js";
export * from "./viatom/pc60.js";
export * from "./viatom/pc66.js";
export * from "./viatom/pc68.js";
export * from "./viatom/pf-pod.js";
export * from "./viatom/pf10aw1.js";
export * from "./viatom/oxysmart.js";
export * from "./viatom/sp20.js";
export * from "./viatom/oxy-models.js";
export * from "./viatom/oxy-s3.js";
export * from "./viatom/oxy-s2.js";
export * from "./viatom/oxy-si.js";
export * from "./viatom/oxy-fe60.js";
export * from "./viatom/oxy2-models.js";
export * from "./viatom/ecg-models.js";
export * from "./viatom/pulsebit.js";
export * from "./viatom/ecn.js";
export * from "./viatom/aoj20a.js";
export * from "./viatom/ap20.js";
export * from "./viatom/bioland.js";
export * from "./viatom/pc100.js";
export * from "./viatom/pc300.js";
export * from "./viatom/poctor.js";
export * from "./viatom/ad5.js";
import { createViatomMd1000, viatomMd1000Gatt, viatomMd1000Device } from "./viatom/md1000.js";
export * from "./viatom/fhr666.js";
export * from "./viatom/vcomin.js";
export * from "./viatom/vtm20f.js";
export * from "./viatom/lem.js";
export * from "./viatom/lpm311.js";
export * from "./viatom/ventilator.js";
export * from "./viatom/bbsm-bs1.js";
export {
  createViatom,
  createViatomBp2,
  createViatomCheckmeLe,
  createViatomCheckmeMonitor,
  createViatomCheckmeMonitorDecoder,
  createViatomCheckmePod,
  createViatomCheckmePro,
  createViatomCheckmeProLive,
  createViatomCheckmeProLiveDecoder,
  createViatomDecoder,
  createViatomDeltaDecoder,
  createViatomEcg,
  createViatomMd1000,
  createViatomPc80,
  createViatomPc80Decoder,
  decodeViatomBattery,
  decodeViatomBp2Info,
  decodeViatomBp2Live,
  decodeViatomBp2Status,
  decodeViatomCheckmeMonitor,
  decodeViatomCheckmePodLive,
  decodeViatomCheckmeProLive,
  decodeViatomConfig,
  decodeViatomEcgInfo,
  decodeViatomEcgLive,
  decodeViatomFileList,
  decodeViatomHidReport,
  decodeViatomInfo,
  decodeViatomLive,
  decodeViatomMonitorLive,
  decodeViatomOxy2KeyReply,
  decodeViatomPc80Packet,
  encodeViatomFileName,
  encodeViatomHidReport,
  encodeViatomOxy2Auth,
  encodeViatomPc80Request,
  encodeViatomPc80Time,
  encodeViatomRequest,
  openViatomBp2Recording,
  openViatomCheckmeLeLog,
  openViatomCheckmeLeRecording,
  openViatomCheckmePodLog,
  openViatomCheckmeProLog,
  openViatomCheckmeProRecording,
  openViatomCheckmeProSleep,
  openViatomEcgLog,
  openViatomEcgRecording,
  openViatomHidLink,
  openViatomPc80Recording,
  openViatomRecording,
  viatomBp2Device,
  viatomBp2Gatt,
  viatomBp2RecordingDevice,
  viatomCheckmeLeGatt,
  viatomCheckmeLeLogDevice,
  viatomCheckmeLeLogName,
  viatomCheckmeLeRecordingDevice,
  viatomCheckmeMonitorDevice,
  viatomCheckmeMonitorGatt,
  viatomCheckmePodDevice,
  viatomCheckmePodGatt,
  viatomCheckmePodLogDevice,
  viatomCheckmeProGatt,
  viatomCheckmeProLiveDevice,
  viatomCheckmeProLiveGatt,
  viatomCheckmeProLogDevice,
  viatomCheckmeProLogName,
  viatomCheckmeProRecordingDevice,
  viatomCheckmeProRecordingName,
  viatomCheckmeProSleepDevice,
  viatomCrc8,
  viatomDevice,
  viatomEcgDevice,
  viatomEcgGatt,
  viatomEcgLogDevice,
  viatomEcgRecordingDevice,
  viatomMd1000Device,
  viatomMd1000Gatt,
  viatomPc80Crc8,
  viatomPc80Device,
  viatomPc80Gatt,
  viatomPc80RecordingDevice,
  viatomPc80ScpBytes,
  viatomPc80ScpCrc16,
  viatomRecordingDevice
};
