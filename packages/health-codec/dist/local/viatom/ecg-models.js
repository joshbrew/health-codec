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
    let text;
    try {
      text = new TextDecoder("utf-8", { fatal: true }).decode(raw);
    } catch {
      throw new ViatomError2("format");
    }
    const a = text.indexOf("{"), z = text.lastIndexOf("}");
    if (a < 0 || z < a || !/^[\s\x00]*$/.test(text.slice(0, a) + text.slice(z + 1)))
      throw new ViatomError2("format");
    let json;
    try {
      json = JSON.parse(text.slice(a, z + 1));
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

// src/integrations/viatom/ecg/codec.ts
import { ViatomError as ViatomError4, viatomGatt } from "../viatom-types.js";

// src/integrations/viatom/ecg/gain.ts
import { ViatomError as ViatomError3 } from "../viatom-types.js";
function viatomEcgGain(calibration) {
  if (calibration === "native-counts") return null;
  if (calibration === "documented-0.002467") return 2467e-6;
  if (calibration === "sdk-analog-ratio") return 1.0035 * 1800 / (4096 * 178.74);
  throw new ViatomError3("input");
}

// src/integrations/viatom/ecg/codec.ts
var viatomEcgGatt = viatomGatt.oxy;
function decodeViatomEcgInfo(family, input) {
  if (!["er1", "er2", "er3", "lepod"].includes(family))
    throw new ViatomError4("input");
  const parsed = decodeViatomInfo("oxy2", input);
  if (parsed.family !== "oxy2") throw new ViatomError4("format");
  const { family: _wire, projectId: _reserved, ...data } = parsed;
  return {
    ...data,
    family,
    reserved18To19: data.raw.slice(18, 20),
    headerProfile: "lepu-info-maxlen31-serial38"
  };
}
function decodeViatomEcgLive(family, input, calibration = "native-counts") {
  if (!["er1", "er2"].includes(family)) throw new ViatomError4("input");
  const scale = viatomEcgGain(calibration);
  const raw = viatomBytes(input, 22), view = new DataView(raw.buffer), count = view.getUint16(20, true);
  if (raw.length !== 22 + count * 2) throw new ViatomError4("format");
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

// src/integrations/viatom/ecg-models/profiles.ts
var viatomEcgModelProfiles = Object.freeze({
  ER1: Object.freeze({ sdkModelId: 7, family: "er1", gatt: viatomEcgGatt }),
  VBeat: Object.freeze({ sdkModelId: 16, family: "er1", gatt: viatomEcgGatt }),
  HHM1: Object.freeze({ sdkModelId: 73, family: "er1", gatt: viatomEcgGatt }),
  ER1S: Object.freeze({ sdkModelId: 127, family: "er1", gatt: viatomEcgGatt }),
  "ER1-S": Object.freeze({
    sdkModelId: 145,
    family: "er1",
    gatt: viatomEcgGatt
  }),
  "ER1-H": Object.freeze({
    sdkModelId: 146,
    family: "er1",
    gatt: viatomEcgGatt
  }),
  "ER1-W": Object.freeze({
    sdkModelId: 147,
    family: "er1",
    gatt: viatomEcgGatt
  }),
  "ER1-L": Object.freeze({
    sdkModelId: 148,
    family: "er1",
    gatt: viatomEcgGatt
  }),
  ER2: Object.freeze({ sdkModelId: 33, family: "er2", gatt: viatomEcgGatt }),
  DuoEK: Object.freeze({ sdkModelId: 8, family: "er2", gatt: viatomEcgGatt }),
  HHM2: Object.freeze({ sdkModelId: 74, family: "er2", gatt: viatomEcgGatt }),
  HHM3: Object.freeze({ sdkModelId: 75, family: "er2", gatt: viatomEcgGatt }),
  "LP ER2": Object.freeze({
    sdkModelId: 77,
    family: "er2",
    gatt: viatomEcgGatt
  }),
  "ER2-S": Object.freeze({
    sdkModelId: 149,
    family: "er2",
    gatt: viatomEcgGatt
  }),
  ER3: Object.freeze({ sdkModelId: 95, family: "er3", gatt: viatomEcgGatt }),
  Lepod: Object.freeze({
    sdkModelId: 96,
    family: "lepod",
    gatt: viatomEcgGatt
  }),
  "Lepod Pro": Object.freeze({
    sdkModelId: 151,
    family: "lepod",
    gatt: viatomEcgGatt
  }),
  "LEPU ER1": Object.freeze({
    sdkModelId: 184,
    family: "er1",
    gatt: viatomEcgGatt
  }),
  CMTouch: Object.freeze({
    sdkModelId: 165,
    family: "er2",
    gatt: viatomEcgGatt
  }),
  "LEPU-ER2": Object.freeze({
    sdkModelId: 168,
    family: "er2",
    gatt: viatomEcgGatt
  }),
  "EZY-HB-01": Object.freeze({
    sdkModelId: 229,
    family: "er2",
    gatt: viatomEcgGatt
  }),
  M12: Object.freeze({ sdkModelId: 152, family: "er3", gatt: viatomEcgGatt }),
  M5: Object.freeze({ sdkModelId: 176, family: "er3", gatt: viatomEcgGatt })
});

// src/integrations/viatom/ecg/config.ts
import { ViatomError as ViatomError5 } from "../viatom-types.js";
function decodeViatomEcgConfig(family, input, maxBytes = 8192) {
  if (!["er1", "er2", "er3", "lepod"].includes(family))
    throw new ViatomError5("input");
  const raw = viatomBytes(input, 0, viatomBound(maxBytes, 1, 65535)), monitor = family === "er3" || family === "lepod";
  if (raw.length < (monitor ? 2 : 1)) throw new ViatomError5("format");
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
  if (!["er3", "lepod"].includes(family)) throw new ViatomError5("input");
  const raw = viatomBytes(input, 0, 4);
  if (raw.length < 1) throw new ViatomError5("format");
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

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/viatom/ecg-models/native.ts
import { ViatomError as ViatomError16 } from "../viatom-types.js";

// src/integrations/viatom/ecg/client.ts
import { ViatomError as ViatomError15 } from "../viatom-types.js";

// src/integrations/viatom/files.ts
import {
  ViatomError as ViatomError6
} from "../viatom-types.js";
function encodeViatomFileName(family, name) {
  const limit = family === "oxy" ? 64 : family === "oxy2" ? 16 : 0;
  if (!limit || typeof name !== "string" || name.length < 1 || name.length > limit || !/^[A-Za-z0-9_.-]+$/.test(name) || name === "." || name === "..")
    throw new ViatomError6("input");
  const bytes = new TextEncoder().encode(name), out = new Uint8Array(family === "oxy" ? bytes.length + 1 : 20);
  out.set(bytes);
  return out;
}
function decodeViatomFileList(family, input) {
  if (family === "oxy") {
    if (typeof input !== "string" || input.length > 8192)
      throw new ViatomError6("format");
    let text = input.trim();
    if (text.startsWith("[")) {
      if (!text.endsWith("]")) throw new ViatomError6("format");
      text = text.slice(1, -1).trim();
    } else if (text.endsWith("]")) throw new ViatomError6("format");
    if (!text) return [];
    const names = text.split(",");
    if (names.length > 255) throw new ViatomError6("capacity");
    return names.map((n, index) => {
      const name = n.trim();
      try {
        encodeViatomFileName("oxy", name);
      } catch {
        throw new ViatomError6("format");
      }
      return { name, index, size: null };
    });
  }
  if (family !== "oxy2" || typeof input === "string")
    throw new ViatomError6("input");
  const bytes = viatomBytes(input, 1, 4081), count = bytes[0];
  if (bytes.length !== 1 + 16 * count) throw new ViatomError6("format");
  return Array.from({ length: count }, (_, index) => {
    const rawName = bytes.slice(1 + 16 * index, 17 + 16 * index), zero = rawName.indexOf(0), end = zero < 0 ? 16 : zero;
    if (rawName.subarray(end).some((b) => b !== 0))
      throw new ViatomError6("format");
    const chars = rawName.subarray(0, end);
    if (chars.some((b) => b > 127)) throw new ViatomError6("format");
    const name = new TextDecoder().decode(chars);
    try {
      encodeViatomFileName("oxy2", name);
    } catch {
      throw new ViatomError6("format");
    }
    return { name, index, size: null, rawName };
  });
}

// src/integrations/viatom/request-session.ts
import {
  ViatomError as ViatomError9,
  viatomGatt as viatomGatt3
} from "../viatom-types.js";

// src/integrations/viatom/command-session.ts
import {
  openCommandGatt
} from "../command-gatt.js";
import { ViatomError as ViatomError8, viatomGatt as viatomGatt2 } from "../viatom-types.js";
import { viatomLinkOwners as owners } from "../viatom-ownership.js";

// src/integrations/viatom/bounded-queue.ts
import { ViatomError as ViatomError7 } from "../viatom-types.js";
function createViatomQueue(capacity) {
  const slots = new Array(viatomBound(capacity, 1, 65536));
  let head = 0, size = 0;
  return {
    get size() {
      return size;
    },
    push(value) {
      if (size === capacity) throw new ViatomError7("capacity");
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
    protocol: input.protocol ? { ...input.protocol } : viatomGatt2.oxy
  };
  if (typeof o.expectedDeviceId !== "string" || !o.expectedDeviceId || o.expectedDeviceId.length > 256 || [o.device, o.openLink].filter(Boolean).length !== 1 || typeof o.initialize !== "function" || o.openLink !== void 0 && typeof o.openLink !== "function" || typeof o.encode !== "function" || typeof o.matches !== "function" || typeof o.validate !== "function" || !o.decoder || typeof o.decoder.push !== "function" || o.onUnsolicited !== void 0 && typeof o.onUnsolicited !== "function")
    throw new ViatomError8("input");
  const timeout = viatomBound(o.timeoutMs ?? 5e3, 1, 3e5), closeTimeout = viatomBound(o.closeTimeoutMs ?? 2e3, 1, 3e4), pause = viatomBound(o.writePauseMs ?? 0, 0, 1e3), decoder = o.decoder, life = new AbortController(), pending = /* @__PURE__ */ new Set(), transformCapacity = viatomBound(o.maxPendingFrames ?? 32, 1, 4096), transformBudget = viatomBound(o.maxPendingBytes ?? 1048576, 1, 67108864), transforms = o.transformFrame ? createViatomQueue(transformCapacity) : void 0, sensitive = new Set(o.sensitiveCommands ?? []);
  if (o.transformFrame !== void 0 && (typeof o.transformFrame !== "function" || typeof o.frameBytes !== "function") || o.dispose !== void 0 && typeof o.dispose !== "function" || [...sensitive].some((n) => !Number.isInteger(n) || n < 0 || n > 255))
    throw new ViatomError8("input");
  let transforming = false, inFlightBytes = 0, pendingTransformFrames = 0, pendingTransformBytes = 0;
  if (o.signal?.aborted) throw new ViatomError8("aborted");
  let sequence = viatomBound(o.initialSequence ?? 0, 0, 254), link, owned = false, closed = false, busy = false, frames = 0, failure, closing, request;
  const normalize = (e) => e instanceof ViatomError8 ? e : new ViatomError8("transport");
  const check = () => {
    if (closed)
      throw failure ?? new ViatomError8(o.signal?.aborted ? "aborted" : "closed");
  };
  const track = (p) => {
    pending.add(p);
    void p.finally(() => pending.delete(p)).catch(() => {
    });
    return p;
  };
  const fail = (e) => {
    failure ??= e ? normalize(e) : new ViatomError8("transport");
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
            failure ??= new ViatomError8("deadline");
            reject(failure);
            void close();
          }, ms);
        }),
        new Promise((_, reject) => {
          cancelled = () => reject(
            failure ?? new ViatomError8(o.signal?.aborted ? "aborted" : "closed")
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
      if (!o.matches(stamped, r.sequence)) throw new ViatomError8("ownership");
      o.validate(stamped);
      request = void 0;
      r.resolve(stamped);
    } else if (!o.onUnsolicited?.(stamped)) throw new ViatomError8("ownership");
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
      if (!Number.isSafeInteger(receivedTimeMs)) throw new ViatomError8("input");
      parsed = decoder.push(bytes, channel);
      for (const frame of parsed) {
        frames++;
        const stamped = { ...frame, receivedTimeMs };
        if (transforms) {
          const charge = o.frameBytes(stamped);
          if (!Number.isSafeInteger(charge) || charge < 1)
            throw new ViatomError8("input");
          if (pendingTransformFrames >= transformCapacity || charge > transformBudget - pendingTransformBytes)
            throw new ViatomError8("capacity");
          transforms.push({ frame: stamped, bytes: charge });
          pendingTransformFrames++;
          pendingTransformBytes += charge;
        } else deliver(stamped);
      }
      if (transforms) void drainTransforms();
      if ((o.rejectPartialWithoutRequest ?? true) && !request && decoder.bufferedBytes)
        throw new ViatomError8("ownership");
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
          reject(failure ?? new ViatomError8("closed"));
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
    if (request) throw new ViatomError8("busy");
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
    if (request) throw new ViatomError8("busy");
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
          Error: ViatomError8
        },
        life.signal,
        fail
      ));
      if (closed) {
        if (candidate && typeof candidate.close === "function" && !owners.has(candidate))
          await candidate.close();
        throw new ViatomError8("closed");
      }
      return candidate;
    });
    if (!link || typeof link !== "object" || typeof link.close !== "function")
      throw new ViatomError8("input");
    if (owners.has(link)) throw new ViatomError8("ownership");
    owners.add(link);
    owned = true;
    if (typeof link.subscribe !== "function" || typeof link.write !== "function" || typeof link.closed !== "boolean")
      throw new ViatomError8("input");
    if (link.closed) throw new ViatomError8("ownership");
    if (link.id !== o.expectedDeviceId) throw new ViatomError8("ownership");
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
      failure ?? new ViatomError8(o.signal?.aborted ? "aborted" : "closed")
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
    if (busy) throw new ViatomError8("busy");
    busy = true;
    const cancelled = () => fail(new ViatomError8("aborted"));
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
    throw new ViatomError9("input");
  const responseStatus = viatomBound(o.responseStatus, 0, 255);
  if (o.accessRequiredStatus !== void 0)
    viatomBound(o.accessRequiredStatus, 0, 255);
  return createViatomCommandSession({
    ...o,
    protocol: viatomGatt3.oxy,
    // Separate internal argument prevents untyped caller option spreads from enabling push in demand facades.
    onUnsolicited: pushBinding,
    rejectPartialWithoutRequest: !pushBinding,
    decoder: createViatomDecoder(o.family, o.maxPayloadBytes),
    encode: (command, sequence, body) => encodeViatomRequest(o.family, command, sequence, body),
    matches: (frame, sequence) => (o.responseCounter ?? "echo-request") === "preserve" || frame.sequence === sequence,
    validate: (frame) => {
      if (frame.status !== responseStatus)
        throw new ViatomError9(
          frame.status === o.accessRequiredStatus ? "access-required" : "device",
          frame.status
        );
    }
  });
}

// src/integrations/viatom/file-transfer.ts
import { ViatomError as ViatomError10 } from "../viatom-types.js";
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
        throw new ViatomError10("input");
      const name = policy.displayName ? policy.displayName(selection) : selection;
      if (typeof name !== "string" || !name) throw new ViatomError10("input");
      const body = policy.encodeName ? policy.encodeName(selection) : encodeViatomFileName("oxy2", selection), max = viatomBound(options.maxBytes ?? 4194304, 1, 67108864), maxChunks = viatomBound(options.maxChunks ?? 8192, 1, 65536), duration = viatomBound(options.timeoutMs ?? 12e4, 1, 36e5), signal = options.signal, onChunk = options.onChunk;
      if (onChunk !== void 0 && typeof onChunk !== "function")
        throw new ViatomError10("input");
      if (signal?.aborted) throw new ViatomError10("aborted");
      return session.operation(async () => {
        const timer = setTimeout(
          () => session.fail(new ViatomError10("deadline")),
          duration
        );
        let end, attempted = false;
        try {
          attempted = true;
          state = "possibly-open";
          const start = await exchange(startCommand, body);
          if (policy.sizeReplyBytes ? start.payload.length !== policy.sizeReplyBytes : start.payload.length < 4)
            throw new ViatomError10("format");
          const size = new DataView(
            start.payload.buffer,
            start.payload.byteOffset,
            start.payload.byteLength
          ).getUint32(0, true);
          if (!size) throw new ViatomError10("format");
          if (size > max) throw new ViatomError10("capacity");
          const bytes = new Uint8Array(size);
          let offset = 0, chunks = 0;
          while (offset < size) {
            if (chunks >= maxChunks) throw new ViatomError10("capacity");
            const position = new Uint8Array(4);
            new DataView(position.buffer).setUint32(0, offset, true);
            const frame = await exchange(dataCommand, position), n = frame.payload.length;
            if (!n || n > size - offset) throw new ViatomError10("format");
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
import { ViatomError as ViatomError11 } from "../viatom-types.js";
function snapshotMonitorPolicy(family, options = {}) {
  if (!["er3", "lepod"].includes(family) || !options || typeof options !== "object")
    throw new ViatomError11("input");
  const wave = options.wave ?? "preserve";
  if (wave === "preserve") return { wave };
  if (!wave || typeof wave !== "object" || wave.codec !== "delta8-mask16-v1")
    throw new ViatomError11("input");
  if (family === "lepod") {
    if (wave.expectedCompressionType === void 0)
      throw new ViatomError11("input");
    viatomBound(wave.expectedCompressionType, 0, 15);
  } else if (wave.expectedCompressionType !== void 0)
    throw new ViatomError11("input");
  const maxFrames = viatomBound(wave.maxFrames ?? 4096, 1, 65536), calibration = wave.calibration ?? "native-counts";
  if (!["native-counts", "documented-0.00244", "sdk-0.00244140625"].includes(
    calibration
  ))
    throw new ViatomError11("input");
  return {
    wave: {
      codec: wave.codec,
      maxFrames,
      calibration,
      ...family === "lepod" ? { expectedCompressionType: wave.expectedCompressionType } : {}
    }
  };
}

// src/integrations/viatom/ecg/axis.ts
import { ViatomError as ViatomError12 } from "../viatom-types.js";
function decodeViatomEr1Axis(input) {
  const raw = viatomBytes(input, 18, 528), count = raw[17];
  if (raw.length !== 18 + count * 2) throw new ViatomError12("format");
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

// src/integrations/viatom/ecg/monitor.ts
import { ViatomError as ViatomError14 } from "../viatom-types.js";

// src/integrations/viatom/ecg/delta.ts
import { ViatomError as ViatomError13 } from "../viatom-types.js";
function createViatomDeltaDecoder(options) {
  if (!options || ![1, 4, 8].includes(options.channels))
    throw new ViatomError13("input");
  const channels = options.channels, maxFrames = viatomBound(options.maxFramesPerPush ?? 4096, 1, 65536), maxInput = viatomBound(options.maxInputBytes ?? 65536, 1, 65536), predictors = new Int16Array(channels), frame = new Int16Array(channels);
  let phase = "delta", lane = 0, mask = 0, low = 0, frames = 0, inputBytes = 0, failed = false, ended = false;
  const pending = () => phase !== "delta" || lane !== 0;
  const signed = (b) => b < 128 ? b : b - 256;
  const word = (n) => n << 16 >> 16;
  return {
    push(input) {
      if (failed || ended) throw new ViatomError13("closed");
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
          throw new ViatomError13("capacity");
        out.set(frame, count * channels);
        count++;
        frames++;
        lane = 0;
        phase = "delta";
      };
      const accept = (n) => {
        predictors[lane] = word(n);
        frame[lane] = predictors[lane];
        lane++;
        if (lane === channels) emit();
        else phase = mask < 0 ? "delta" : "masked";
      };
      try {
        for (const b of raw) {
          inputBytes++;
          if (!Number.isSafeInteger(inputBytes) || !Number.isSafeInteger(frames))
            throw new ViatomError13("capacity");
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
                if (lane) throw new ViatomError13("format");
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
      if (failed) throw new ViatomError13("closed");
      if (pending()) {
        failed = true;
        throw new ViatomError13("format");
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
    throw new ViatomError14("input");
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
  const wave = policy.wave ?? "preserve";
  if (wave !== "preserve") {
    if (channels === null) throw new ViatomError14("unsupported");
    if (!er3 && wave.expectedCompressionType !== compressionType)
      throw new ViatomError14("unsupported");
    const calibration = wave.calibration ?? "native-counts";
    if (declaredLengthRaw === 0 !== (compressed.length === 0))
      throw new ViatomError14("format");
    const decoder = createViatomDeltaDecoder({
      channels,
      maxFramesPerPush: wave.maxFrames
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
    throw new ViatomError15("input");
  const monitor = input.family === "er3" || input.family === "lepod";
  if (monitor && (!input.expectedBranch || !input.expectedFirmware))
    throw new ViatomError15("input");
  if (monitor ? input.calibration !== void 0 : input.decode !== void 0)
    throw new ViatomError15("input");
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
      throw new ViatomError15("ownership");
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
      if (!readyDone) throw new ViatomError15("closed");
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

// src/integrations/viatom/ecg-models/native.ts
function snapshotEcgModel(input) {
  if (!input || input.profile !== "ecg-models-sdk139-readonly" || !Object.hasOwn(viatomEcgModelProfiles, input.model) || typeof input.expectedSerial !== "string" || !/^[\x20-\x7e]{1,18}$/.test(input.expectedSerial) || typeof input.expectedBranch !== "string" || !/^[\x20-\x7e]{8}$/.test(input.expectedBranch) || !Array.isArray(input.expectedFirmware) || input.expectedFirmware.length !== 4 || [...input.expectedFirmware].some(
    (v) => !Number.isInteger(v) || v < 0 || v > 255
  ) || ["family", "expectedInfo", "expectedInfoPayload", "fileAccess", "hid"].some(
    (k) => Object.hasOwn(input, k)
  ))
    throw new ViatomError16("input");
  const family = viatomEcgModelProfiles[input.model].family, monitor = family === "er3" || family === "lepod";
  if (monitor ? input.calibration !== void 0 : input.decode !== void 0)
    throw new ViatomError16("input");
  return {
    ...input,
    source: createSource({ ...input.source, deviceId: input.expectedDeviceId }),
    expectedFirmware: [...input.expectedFirmware],
    ...monitor ? { decode: snapshotMonitorPolicy(family, input.decode) } : {}
  };
}
function createViatomEcgModel(input) {
  const o = snapshotEcgModel(input), p = viatomEcgModelProfiles[o.model];
  const c = createViatomEcg({ ...o, family: p.family });
  return Object.freeze({
    ...c,
    get closed() {
      return c.closed;
    },
    metadata() {
      return {
        ...c.metadata(),
        profile: o.profile,
        model: o.model,
        sdkModelId: p.sdkModelId,
        identity: "selected-link-and-pinned-native-info"
      };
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

// src/integrations/viatom/ecg/device-core.ts
import { ViatomError as ViatomError17 } from "../viatom-types.js";
function viatomEcgLiveDevice(mapping, input, connect) {
  const monitor = input.family === "er3" || input.family === "lepod";
  if (!mapping || !Object.keys(mapping).length || Object.entries(mapping).some(
    ([k, v]) => ![
      "ecg",
      "heartRate",
      "activity",
      "profile",
      ...input.family === "er1" ? ["accelerometer"] : [],
      ...monitor ? ["oxygenSaturation", "temperature", "respiration"] : []
    ].includes(k) || v !== true
  ))
    throw new ViatomError17("input");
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
    Object.keys(mapping).map((k) => [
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

// src/integrations/viatom/ecg-models/device.ts
function viatomEcgModelDevice(mapping, input) {
  const o = snapshotEcgModel(input), family = viatomEcgModelProfiles[o.model].family;
  return viatomEcgLiveDevice(
    mapping,
    { ...o, family },
    (prepared, signal) => createViatomEcgModel({
      ...o,
      source: prepared.source,
      signal
    })
  );
}
export {
  createViatomEcgModel,
  decodeViatomEcgConfig,
  decodeViatomEr1Axis,
  decodeViatomMonitorMode,
  viatomEcgModelDevice,
  viatomEcgModelProfiles
};
