// src/local/viatom/oxy2-models.ts
import { ViatomError as ViatomError24, viatomGatt as viatomGatt4 } from "../viatom-types.js";

// src/integrations/viatom/info38.ts
import { ViatomError } from "../viatom-types.js";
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

// src/integrations/viatom/oxy-models/raw-ppg.ts
import { ViatomError as ViatomError3 } from "../viatom-types.js";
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
  if (raw.length < 2) throw new ViatomError3("format");
  const view = new DataView(raw.buffer, raw.byteOffset, raw.byteLength), count = view.getUint16(0, true);
  if (raw.length !== 2 + count * 9) throw new ViatomError3("format");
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

// src/integrations/viatom/oxy2-models/profiles.ts
import { viatomGatt } from "../viatom-types.js";
var viatomOxy2ModelProfiles = Object.freeze({
  "O2Ring SF": Object.freeze({
    sdkModelId: 219,
    family: "oxy2",
    gatt: viatomGatt.oxy2
  }),
  O2MP: Object.freeze({
    sdkModelId: 220,
    family: "oxy2",
    gatt: viatomGatt.oxy2
  }),
  "O2Ring SP": Object.freeze({
    sdkModelId: 221,
    family: "oxy2",
    gatt: viatomGatt.oxy2
  }),
  "O2Ring SC": Object.freeze({
    sdkModelId: 226,
    family: "oxy2",
    gatt: viatomGatt.oxy2
  }),
  /** Exact SDK label;MODEL_O2RING_S. Explicit selected protocol,not shipping-firmware acceptance. */
  "O2Ring S": Object.freeze({
    sdkModelId: 124,
    family: "oxy2",
    gatt: viatomGatt.oxy2
  }),
  /** Exact SDK label;MODEL_S8_AW. Explicit selected protocol,not shipping-firmware acceptance. */
  "S8-AW": Object.freeze({
    sdkModelId: 144,
    family: "oxy2",
    gatt: viatomGatt.oxy2
  }),
  /** Exact SDK label;MODEL_BAND_WU. Explicit selected protocol,not shipping-firmware acceptance. */
  "Band-WU": Object.freeze({
    sdkModelId: 175,
    family: "oxy2",
    gatt: viatomGatt.oxy2
  }),
  /** Exact SDK label;MODEL_SHQO2_PRO. Explicit selected protocol,not shipping-firmware acceptance. */
  SHQO2Pro: Object.freeze({
    sdkModelId: 180,
    family: "oxy2",
    gatt: viatomGatt.oxy2
  }),
  /** Exact SDK label;MODEL_O2RMED_S. Explicit selected protocol,not shipping-firmware acceptance. */
  "O2RMed S": Object.freeze({
    sdkModelId: 227,
    family: "oxy2",
    gatt: viatomGatt.oxy2
  })
});

// src/integrations/viatom/oxy2-models/native.ts
import { ViatomError as ViatomError12 } from "../viatom-types.js";

// src/integrations/viatom/cipher-owner.ts
import {
  ViatomError as ViatomError4
} from "../viatom-types.js";
import { viatomCipherOwners as owners } from "../viatom-ownership.js";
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
import { ViatomError as ViatomError5 } from "../viatom-types.js";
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
  const equal2 = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
  if (info.hardware !== known.hardware || !equal2(info.firmware, known.firmware) || !equal2(info.bootloader, known.bootloader) || !equal2(info.branchBytes, known.branchBytes) || info.fileVersion !== known.fileVersion || info.deviceType !== known.deviceType || !equal2(info.protocolBytes, known.protocolBytes) || !equal2(info.serialBytes, known.serialBytes))
    throw new ViatomError5("ownership");
}

// src/integrations/viatom/identity.ts
import {
  ViatomError as ViatomError6
} from "../viatom-types.js";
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
    throw new ViatomError6("input");
  return { ...value };
}
function pinViatomInfo(info, serial, pins) {
  if (serial !== void 0 && String(info.family === "oxy" ? info.SN : info.serial) !== String(serial))
    throw new ViatomError6("ownership");
  if (!pins) return;
  if (info.family !== "oxy") throw new ViatomError6("ownership");
  for (const key of [
    "SN",
    "SoftwareVer",
    "HardwareVer",
    "BranchCode",
    "Model"
  ])
    if (pins[key] !== void 0 && info[key] !== pins[key])
      throw new ViatomError6("ownership");
}

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/viatom/client.ts
import { viatomLinkOwners as owners2 } from "../viatom-ownership.js";
import {
  openCommandGatt
} from "../command-gatt.js";
import {
  ViatomError as ViatomError10,
  viatomGatt as viatomGatt2
} from "../viatom-types.js";

// src/local/ports.ts
var BytePortError = class extends Error {
  constructor(code) {
    super(`Local byte transport: ${code}`);
    this.code = code;
    this.name = "BytePortError";
  }
  code;
};
var integer = (value, min, max) => {
  if (!Number.isSafeInteger(value) || value < min || value > max) throw new BytePortError("input");
  return value;
};
var ownership = /* @__PURE__ */ new WeakSet();
function ownedBytes(input, max) {
  if (!(input instanceof Uint8Array) || input.byteLength > max || typeof SharedArrayBuffer !== "undefined" && input.buffer instanceof SharedArrayBuffer) throw new BytePortError("input");
  return new Uint8Array(input);
}
function lifetime(device, options, onClose) {
  options = { ...options };
  const timeout = integer(options.timeoutMs ?? 3e4, 1, 3e5), closeTimeout = integer(options.closeTimeoutMs ?? 2e3, 1, 3e4), maxPacketBytes = integer(options.maxPacketBytes ?? 65536, 1, 16 * 1024 ** 2);
  if (!device || typeof device.open !== "function" || typeof device.close !== "function") throw new BytePortError("input");
  if (options.signal?.aborted) throw new BytePortError("aborted");
  if (device.opened || ownership.has(device)) throw new BytePortError("ownership");
  ownership.add(device);
  let closed = false, reason, closing, opening, stop;
  const pending = /* @__PURE__ */ new Set();
  const cancelCalls = /* @__PURE__ */ new Set();
  const track = (promise) => {
    pending.add(promise);
    void promise.finally(() => pending.delete(promise)).catch(() => {
    });
    return promise;
  };
  function close(error = new BytePortError("closed")) {
    if (closing) return closing;
    let finishClose;
    closing = new Promise((resolve) => {
      finishClose = resolve;
    });
    closed = true;
    reason = error;
    options.signal?.removeEventListener("abort", aborted);
    for (const cancel of [...cancelCalls]) cancel(error);
    try {
      onClose();
    } catch {
    }
    stop = Promise.resolve().then(() => device.close()).catch(() => {
    });
    const settled = (async () => {
      await opening.catch(() => {
      });
      await Promise.allSettled([...pending]);
      await stop;
      try {
        if (device.opened) await device.close();
        if (device.opened) return false;
      } catch {
        return false;
      }
      ownership.delete(device);
      return true;
    })();
    const timer = setTimeout(() => finishClose({ forced: true }), closeTimeout);
    void settled.then((ok) => {
      clearTimeout(timer);
      finishClose({ forced: !ok });
    });
    return closing;
  }
  const aborted = () => {
    void close(new BytePortError("aborted"));
  };
  options.signal?.addEventListener("abort", aborted, { once: true });
  opening = track(Promise.resolve().then(() => {
    if (closed) throw reason;
    return device.open();
  }));
  async function call(operation, signal, deadlineMs = timeout) {
    if (closed) throw reason;
    if (signal?.aborted) {
      void close(new BytePortError("aborted"));
      throw new BytePortError("aborted");
    }
    return new Promise((resolve, reject) => {
      let done = false;
      const finish = (error, value) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        signal?.removeEventListener("abort", abort);
        cancelCalls.delete(cancel);
        if (error) reject(error);
        else resolve(value);
      };
      const cancel = (error) => finish(error);
      cancelCalls.add(cancel);
      const abort = () => {
        const error = new BytePortError("aborted");
        void close(error);
        finish(error);
      };
      const timer = deadlineMs === null ? void 0 : setTimeout(() => {
        const error = new BytePortError("deadline");
        void close(error);
        finish(error);
      }, deadlineMs);
      signal?.addEventListener("abort", abort, { once: true });
      if (signal?.aborted) {
        abort();
        return;
      }
      track(Promise.resolve().then(() => {
        if (closed) throw reason;
        return operation();
      })).then((value) => finish(closed ? reason : void 0, value), (failure) => {
        const error = closed ? reason : failure instanceof BytePortError ? failure : new BytePortError("transport");
        void close(error);
        finish(error);
      });
    });
  }
  const ready = call(() => opening);
  void ready.catch(() => {
  });
  return { get closed() {
    return closed;
  }, get reason() {
    return reason ?? new BytePortError("closed");
  }, ready, call, close, maxPacketBytes };
}
function openHidPort(device, options = {}) {
  options = { ...options };
  const maxReports = integer(options.maxQueuedReports ?? 64, 1, 4096), maxBytes = integer(options.maxQueuedBytes ?? 1024 ** 2, 1, 64 * 1024 ** 2);
  const readTimeout = options.readTimeoutMs === null ? null : options.readTimeoutMs === void 0 ? options.timeoutMs ?? 3e4 : integer(options.readTimeoutMs, 1, 3e5);
  const ring = new Array(maxReports);
  let head = 0, size = 0, queuedBytes = 0, reading = false, writing = false, pending;
  const state = lifetime(device, options, () => {
    device.removeEventListener("inputreport", listener);
    ring.fill(void 0);
    size = queuedBytes = 0;
    pending?.reject(state.reason);
    pending = void 0;
    if (state.reason.code !== "closed") try {
      options.onError?.(state.reason);
    } catch {
    }
  });
  const listener = (event) => {
    if (state.closed) return;
    try {
      const report = event;
      integer(report.reportId, 0, 255);
      if (!(report.data instanceof DataView) || report.data.byteLength > state.maxPacketBytes) throw new BytePortError("capacity");
      const bytes = new Uint8Array(new Uint8Array(report.data.buffer, report.data.byteOffset, report.data.byteLength)), packet = { transport: "hid", bytes, reportId: report.reportId, receivedTimeMs: Date.now() };
      if (pending) {
        const request = pending;
        pending = void 0;
        request.resolve(packet);
        return;
      }
      if (size >= maxReports || queuedBytes + bytes.length > maxBytes) throw new BytePortError("capacity");
      ring[(head + size) % maxReports] = packet;
      size++;
      queuedBytes += bytes.length;
    } catch (error) {
      void state.close(error instanceof BytePortError ? error : new BytePortError("transport"));
    }
  };
  try {
    device.addEventListener("inputreport", listener);
  } catch {
    void state.close(new BytePortError("transport"));
    throw new BytePortError("transport");
  }
  return {
    get closed() {
      return state.closed;
    },
    get error() {
      return state.closed ? state.reason : void 0;
    },
    ready: state.ready,
    close: () => state.close(),
    async read({ signal } = {}) {
      if (reading) throw new BytePortError("busy");
      if (state.closed) throw state.reason;
      reading = true;
      try {
        return await state.call(async () => {
          await state.ready;
          if (state.closed) throw state.reason;
          if (size) {
            const packet = ring[head];
            ring[head] = void 0;
            head = (head + 1) % maxReports;
            size--;
            queuedBytes -= packet.bytes.length;
            return packet;
          }
          return new Promise((resolve, reject) => {
            pending = { resolve, reject };
          });
        }, signal, readTimeout);
      } finally {
        reading = false;
      }
    },
    async write(bytes, { reportId, signal }) {
      integer(reportId, 0, 255);
      const snapshot = ownedBytes(bytes, state.maxPacketBytes);
      if (writing) throw new BytePortError("busy");
      writing = true;
      try {
        await state.call(async () => {
          await state.ready;
          if (state.closed) throw state.reason;
          await device.sendReport(reportId, snapshot);
        }, signal);
      } finally {
        writing = false;
      }
    },
    async writeFeature(bytes, { reportId, signal }) {
      integer(reportId, 0, 255);
      if (!device.sendFeatureReport) throw new BytePortError("input");
      const snapshot = ownedBytes(bytes, state.maxPacketBytes);
      if (writing) throw new BytePortError("busy");
      writing = true;
      try {
        await state.call(async () => {
          await state.ready;
          if (state.closed) throw state.reason;
          await device.sendFeatureReport(reportId, snapshot);
        }, signal);
      } finally {
        writing = false;
      }
    },
    async readFeature(reportId, { signal } = {}) {
      integer(reportId, 0, 255);
      if (!device.receiveFeatureReport) throw new BytePortError("input");
      if (writing) throw new BytePortError("busy");
      writing = true;
      try {
        return await state.call(async () => {
          await state.ready;
          if (state.closed) throw state.reason;
          const view = await device.receiveFeatureReport(reportId);
          if (!(view instanceof DataView) || view.byteLength > state.maxPacketBytes) throw new BytePortError("capacity");
          return new Uint8Array(new Uint8Array(view.buffer, view.byteOffset, view.byteLength));
        }, signal);
      } finally {
        writing = false;
      }
    }
  };
}

// src/integrations/viatom/hid.ts
import {
  ViatomError as ViatomError7,
  viatomHid
} from "../viatom-types.js";
function decodeViatomHidReport(input, reportId = 0) {
  if (reportId !== 0) throw new ViatomError7("unsupported");
  if (input?.length !== 64) throw new ViatomError7("format");
  const raw = viatomBytes(input, 64, 64), n = raw[0];
  if (n < 1 || n > 63 || raw.subarray(n + 1).some((b) => b !== 0))
    throw new ViatomError7("format");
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
    throw new ViatomError7("ownership");
  if (d.vendorId !== viatomHid.vendorId || d.productId !== viatomHid.productId)
    throw new ViatomError7("unsupported");
  if (typeof d.open !== "function" || typeof d.close !== "function" || typeof d.sendReport !== "function" || typeof d.addEventListener !== "function" || typeof d.removeEventListener !== "function")
    throw new ViatomError7("input");
  if (d.collections !== void 0) {
    let count = 0, input = false, output = false;
    const visit = (nodes, depth) => {
      if (!Array.isArray(nodes) || depth > 8 || nodes.length > 64)
        throw new ViatomError7("capacity");
      for (const c of nodes) {
        if (!c || ++count > 64) throw new ViatomError7("capacity");
        for (const direction of ["inputReports", "outputReports"]) {
          const reports = c[direction] ?? [];
          if (!Array.isArray(reports) || reports.length > 64)
            throw new ViatomError7("capacity");
          for (const r of reports) {
            if (!r || r.reportId !== 0 || !Array.isArray(r.items) || r.items.length > 128)
              throw new ViatomError7("unsupported");
            let bits = 0;
            for (const item of r.items) {
              if (!item) throw new ViatomError7("input");
              bits += viatomBound(item.reportSize, 1, 65535) * viatomBound(item.reportCount, 1, 65535);
            }
            if (bits !== 512) throw new ViatomError7("unsupported");
            if (direction === "inputReports") input = true;
            else output = true;
          }
        }
        if (c.children) visit(c.children, depth + 1);
      }
    };
    visit(d.collections, 0);
    if (!input || !output) throw new ViatomError7("unsupported");
  }
  return { kind: "hid", deviceId: id, ...viatomHid };
}
function openViatomHidLink(selection, expectedDeviceId, options = {}) {
  const s = { ...selection }, o = { ...options }, identity = validateViatomHid(s, expectedDeviceId), timeout = viatomBound(o.timeoutMs ?? 5e3, 1, 3e5), closeTimeout = viatomBound(o.closeTimeoutMs ?? 2e3, 1, 3e4), queue = viatomBound(s.maxQueuedReports ?? 64, 1, 4096);
  if (s.onReport !== void 0 && typeof s.onReport !== "function")
    throw new ViatomError7("input");
  if (o.signal?.aborted) throw new ViatomError7("aborted");
  const life = new AbortController();
  let closed = false, subscribed = false, writing = false, closing, receive;
  let reason, receivedReports = 0, writtenReports = 0, receivedBytes = 0, writtenBytes = 0;
  const normalize = (e) => e instanceof ViatomError7 ? e : e instanceof BytePortError ? new ViatomError7(e.code) : new ViatomError7("transport");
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
    reason ??= new ViatomError7("aborted");
    void close();
  };
  const lost = (event) => {
    if (event.device === s.device)
      fault(new ViatomError7("closed"));
  };
  function check() {
    if (closed || port.closed)
      throw reason ?? (port.error ? normalize(port.error) : new ViatomError7("closed"));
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
        const e = new ViatomError7("deadline");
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
      cancel(reason ?? new ViatomError7("closed"));
    life.abort();
    return closing = port.close().catch(() => ({ forced: true }));
  }
  try {
    o.signal?.addEventListener("abort", abort, { once: true });
    events?.addEventListener("disconnect", lost);
  } catch {
    void close();
    throw new ViatomError7("transport");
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
      if (subscribed) throw new ViatomError7("busy");
      if (typeof fn !== "function") throw new ViatomError7("input");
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
      if (writing) throw new ViatomError7("busy");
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
      throw new ViatomError7("unsupported");
    }
  };
}

// src/integrations/viatom/auth.ts
import {
  ViatomError as ViatomError8
} from "../viatom-types.js";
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
    throw new ViatomError8("input");
  viatomBound(input.attMtu, 247, 517);
  return { deviceId, attMtu: input.attMtu, notificationMode: "notification" };
}
function encodeViatomOxy2Auth(unixSeconds, serialPrefix = "0000", encoding = "sdk-bit-shifts") {
  viatomBound(unixSeconds, 0, 4294967295);
  if (typeof serialPrefix !== "string" || !/^[\x20-\x7e]{4}$/.test(serialPrefix) || !["sdk-bit-shifts", "desktop-u32le"].includes(encoding))
    throw new ViatomError8("input");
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
      throw new ViatomError8("access-required");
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
    throw new ViatomError8("input");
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
  ViatomError as ViatomError9
} from "../viatom-types.js";
function encodeViatomFileName(family, name) {
  const limit = family === "oxy" ? 64 : family === "oxy2" ? 16 : 0;
  if (!limit || typeof name !== "string" || name.length < 1 || name.length > limit || !/^[A-Za-z0-9_.-]+$/.test(name) || name === "." || name === "..")
    throw new ViatomError9("input");
  const bytes = new TextEncoder().encode(name), out = new Uint8Array(family === "oxy" ? bytes.length + 1 : 20);
  out.set(bytes);
  return out;
}
function decodeViatomFileList(family, input) {
  if (family === "oxy") {
    if (typeof input !== "string" || input.length > 8192)
      throw new ViatomError9("format");
    let text = input.trim();
    if (text.startsWith("[")) {
      if (!text.endsWith("]")) throw new ViatomError9("format");
      text = text.slice(1, -1).trim();
    } else if (text.endsWith("]")) throw new ViatomError9("format");
    if (!text) return [];
    const names = text.split(",");
    if (names.length > 255) throw new ViatomError9("capacity");
    return names.map((n, index) => {
      const name = n.trim();
      try {
        encodeViatomFileName("oxy", name);
      } catch {
        throw new ViatomError9("format");
      }
      return { name, index, size: null };
    });
  }
  if (family !== "oxy2" || typeof input === "string")
    throw new ViatomError9("input");
  const bytes = viatomBytes(input, 1, 4081), count = bytes[0];
  if (bytes.length !== 1 + 16 * count) throw new ViatomError9("format");
  return Array.from({ length: count }, (_, index) => {
    const rawName = bytes.slice(1 + 16 * index, 17 + 16 * index), zero = rawName.indexOf(0), end = zero < 0 ? 16 : zero;
    if (rawName.subarray(end).some((b) => b !== 0))
      throw new ViatomError9("format");
    const chars = rawName.subarray(0, end);
    if (chars.some((b) => b > 127)) throw new ViatomError9("format");
    const name = new TextDecoder().decode(chars);
    try {
      encodeViatomFileName("oxy2", name);
    } catch {
      throw new ViatomError9("format");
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
    throw new ViatomError10("input");
  if (o.hid) {
    if (o.family !== "oxy2") throw new ViatomError10("unsupported");
    validateViatomHid(o.hid, o.expectedDeviceId);
  }
  if (o.fileAccess) {
    if (o.family !== "oxy2") throw new ViatomError10("input");
    if (o.fileAccess.mode === "host-prepared-plaintext")
      viatomBound(o.fileAccess.maxChunkBytes, 1, 512);
    else if (o.fileAccess.mode === "t8520-no-reply" || o.fileAccess.mode === "o2rings-hid-no-reply") {
      const a = o.fileAccess;
      if (!(a.mode === "t8520-no-reply" ? ["2D010001", "2D010002"] : ["2D010001"]).includes(a.expectedBranch) || (a.mode === "t8520-no-reply" ? !!o.hid : !o.hid) || a.autoRtSwitch !== 0 || a.clearFileReadState !== void 0 && typeof a.clearFileReadState !== "boolean")
        throw new ViatomError10("input");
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
        throw new ViatomError10("input");
      if (a.mode === "oxy2-ble-key-reply" && typeof a.transport !== "function")
        validateViatomTransport(a.transport, o.expectedDeviceId);
      viatomBound(a.authTimeoutMs ?? 1e3, 1, 1e4);
      if (a.encryptedReplyCommands && (new Set(a.encryptedReplyCommands).size !== a.encryptedReplyCommands.length || a.encryptedReplyCommands.some(
        (c) => !viatomEncryptedReplyCommands.includes(c)
      )))
        throw new ViatomError10("input");
      encodeViatomOxy2Auth(
        a.unixSeconds ?? Math.floor(Date.now() / 1e3),
        a.serialPrefix,
        a.authEncoding
      ).fill(0);
    } else throw new ViatomError10("input");
  }
  if (o.signal?.aborted) throw new ViatomError10("aborted");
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
      throw new ViatomError10(o.signal?.aborted ? "aborted" : "closed");
  };
  const normalize = (e) => e instanceof ViatomError10 ? e : new ViatomError10("transport");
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
  function receive(bytes, receivedTimeMs = Date.now()) {
    if (closed) return;
    try {
      if (!Number.isSafeInteger(receivedTimeMs)) throw new ViatomError10("input");
      for (const f of decoder.push(bytes)) {
        frames++;
        if (authAttempted && f.command === 255 && !(isViatomKeyAccess(o.fileAccess) && request?.command === 255)) {
          f.payload.fill(0);
          f.raw.fill(0);
          throw new ViatomError10("access-required", f.status);
        }
        if (authGuard) throw new ViatomError10("ownership");
        const r = request;
        if (!r) {
          if (++ignored > 64) throw new ViatomError10("capacity");
          continue;
        }
        if (f.sequence !== r.sequence || o.family === "oxy2" && f.command !== r.command)
          throw new ViatomError10("ownership");
        if (f.status !== (o.family === "oxy" ? 0 : 1))
          throw new ViatomError10(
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
    if (request) throw new ViatomError10("busy");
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
          throw new ViatomError10("format");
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
          if (frame.payload.length % 16) throw new ViatomError10("format");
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
      throw new ViatomError10("ownership");
    if (a.mode === "o2rings-hid-no-reply" && info.firmware.some((v, i) => v !== [1, 0, 5, 0][i]))
      throw new ViatomError10("ownership");
    let transport;
    if (a.mode === "t8520-no-reply") {
      const observe = a.transport;
      transport = validateViatomTransport(
        typeof observe === "function" ? await bounded2(
          async () => observe({ deviceId: o.expectedDeviceId, signal: life.signal })
        ) : observe,
        o.expectedDeviceId
      );
    } else if (!hidLink) throw new ViatomError10("input");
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
            reject(failure ?? new ViatomError10("closed"));
          };
          const timer = setTimeout(done, quiet);
          life.signal.addEventListener("abort", cancel, { once: true });
          if (life.signal.aborted) cancel();
        });
        if (decoder.bufferedBytes) throw new ViatomError10("format");
      }, timeout + quiet);
    } finally {
      authGuard = false;
    }
    check();
    sequence = 0;
    autoRtSwitch = "possibly-zero";
    const auto = await exchange(16, Uint8Array.of(0));
    if (auto.payload.length) throw new ViatomError10("format");
    autoRtSwitch = "zero-acknowledged";
    const configurationRaw = await exchange(0), configuration2 = decodeViatomConfig(configurationRaw.payload);
    let fileReadReset;
    if (a.clearFileReadState) {
      fileState = "possibly-open";
      fileReadReset = await exchange(244);
      if (fileReadReset.payload.length) throw new ViatomError10("format");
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
        throw new ViatomError10("ownership");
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
        if (closed) throw new ViatomError10("closed");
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
    if (bodyOf(auto).length) throw new ViatomError10("format");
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
      if (bodyOf(fileReadReset).length) throw new ViatomError10("format");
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
          protocol: viatomGatt2[o.family],
          Error: ViatomError10
        },
        life.signal,
        fail
      ));
      if (closed) {
        if (!owners2.has(candidate)) await candidate.close();
        throw new ViatomError10("closed");
      }
      return candidate;
    });
    if (!link || link.closed || owners2.has(link))
      throw new ViatomError10("ownership");
    owners2.add(link);
    owned = true;
    if (link.id !== o.expectedDeviceId) throw new ViatomError10("ownership");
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
    request?.reject(new ViatomError10(o.signal?.aborted ? "aborted" : "closed"));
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
    if (busy) throw new ViatomError10("busy");
    busy = true;
    const cancelled = () => fail(new ViatomError10("aborted"));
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
      throw new ViatomError10("access-required");
  };
  async function readFile(name, options = {}) {
    const body = encodeViatomFileName(o.family, name), max = viatomBound(options.maxBytes ?? 4194304, 1, 67108864), maxChunks = viatomBound(options.maxChunks ?? 8192, 1, 65536), duration = viatomBound(options.timeoutMs ?? 12e4, 1, 36e5), signal = options.signal, onChunk = options.onChunk;
    if (onChunk !== void 0 && typeof onChunk !== "function")
      throw new ViatomError10("input");
    if (signal?.aborted) throw new ViatomError10("aborted");
    checkFileAccess();
    return operation(async () => {
      const timer = setTimeout(
        () => fail(new ViatomError10("deadline")),
        duration
      );
      let start, end, attempted = false;
      try {
        if (signal?.aborted) {
          fail(new ViatomError10("aborted"));
          check();
        }
        attempted = true;
        fileState = "possibly-open";
        start = await exchange(o.family === "oxy" ? 3 : 242, body);
        const startBody = bodyOf(start);
        if (startBody.length < 4) throw new ViatomError10("format");
        const size = new DataView(
          startBody.buffer,
          startBody.byteOffset,
          startBody.byteLength
        ).getUint32(0, true);
        if (size === 0) throw new ViatomError10("format");
        if (size > max) throw new ViatomError10("capacity");
        const bytes = new Uint8Array(size);
        let offset = 0, chunks = 0;
        while (offset < size) {
          if (chunks >= maxChunks) throw new ViatomError10("capacity");
          const position = new Uint8Array(4);
          new DataView(position.buffer).setUint32(0, offset, true);
          const frame = await exchange(
            o.family === "oxy" ? 4 : 243,
            o.family === "oxy" ? void 0 : position,
            chunks
          ), n = bodyOf(frame).length;
          if (!n || n > size - offset) throw new ViatomError10("format");
          if (o.fileAccess && n > (o.fileAccess.mode === "host-prepared-plaintext" ? o.fileAccess.maxChunkBytes : 512))
            throw new ViatomError10("capacity");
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
      if (!info || !readyDone) throw new ViatomError10("closed");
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
          if (next.family !== "oxy") throw new ViatomError10("format");
          pinViatomInfo(next, o.expectedSerial, o.expectedInfo);
          info = next;
          infoResponse = raw;
          if (typeof next.FileList !== "string")
            throw new ViatomError10("unsupported");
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

// src/integrations/viatom/a5-binding.ts
import { ViatomError as ViatomError11 } from "../viatom-types.js";
function snapshotViatomA5Binding(input) {
  if (!input || ["family", "expectedSerial", "expectedInfo", "hid", "waveform"].some(
    (k) => Object.hasOwn(input, k)
  ) || typeof input.expectedDeviceId !== "string" || !input.expectedDeviceId || input.expectedDeviceId.length > 256 || [input.device, input.openLink].filter(Boolean).length !== 1 || input.openLink !== void 0 && typeof input.openLink !== "function")
    throw new ViatomError11("input");
  const expectedInfoPayload = snapshotViatomBinaryIdentity(
    input.expectedInfoPayload,
    "oxy2"
  );
  if (!expectedInfoPayload) throw new ViatomError11("input");
  viatomBound(input.timeoutMs ?? 5e3, 1, 3e5);
  viatomBound(input.closeTimeoutMs ?? 2e3, 1, 3e4);
  viatomBound(input.maxPayloadBytes ?? 8192, 38, 65535);
  viatomBound(input.writePauseMs ?? 0, 0, 1e3);
  return {
    ...input,
    source: createSource({ ...input.source, deviceId: input.expectedDeviceId }),
    expectedInfoPayload,
    fileAccess: snapshotViatomAccess(input.fileAccess)
  };
}

// src/integrations/viatom/oxy2-models/native.ts
function snapshotOxy2Model(input) {
  if (!input || input.profile !== "oxy2-models-sdk139" || !Object.hasOwn(viatomOxy2ModelProfiles, input.model))
    throw new ViatomError12("input");
  return { ...input, ...snapshotViatomA5Binding(input) };
}
function createViatomOxy2Model(input) {
  const o = snapshotOxy2Model(input), c = createViatom({ ...o, family: "oxy2" });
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
        sdkModelId: viatomOxy2ModelProfiles[o.model].sdkModelId,
        radio: "e8fb",
        identity: "selected-link-and-stable-binary-info"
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

// src/integrations/viatom/device.ts
import {
  ViatomError as ViatomError13
} from "../viatom-types.js";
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
    throw new ViatomError13("input");
};
function viatomLiveDevice(mapping, input, open) {
  checkMapping(mapping);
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
  }, selected = { ...mapping };
  if (selected.ppg === true && o.family === "oxy" && !o.waveform)
    throw new ViatomError13("input");
  const routes = Object.fromEntries(
    Object.keys(selected).map((k) => [
      k,
      {
        read: async (c) => {
          if (k === "profile")
            return { kind: "profile", source, profile: c.metadata() };
          if (k === "ppg" && selected.ppg === "raw-optical") {
            if (!("getRawPpg" in c)) throw new ViatomError13("unsupported");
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

// src/integrations/viatom/oxy2-models/device.ts
function viatomOxy2ModelDevice(mapping, input) {
  const o = snapshotOxy2Model(input);
  return viatomLiveDevice(
    mapping,
    { ...o, family: "oxy2" },
    (prepared, signal) => createViatomOxy2Model({
      ...o,
      source: prepared.source,
      expectedInfoPayload: prepared.expectedInfoPayload,
      signal
    })
  );
}

// src/integrations/viatom/oxy2-models/automatic/native.ts
import { ViatomError as ViatomError18 } from "../viatom-types.js";

// src/integrations/viatom/oxy-auto/native.ts
import { ViatomError as ViatomError17 } from "../viatom-types.js";

// src/integrations/viatom/bounded-queue.ts
import { ViatomError as ViatomError14 } from "../viatom-types.js";
function createViatomQueue(capacity) {
  const slots = new Array(viatomBound(capacity, 1, 65536));
  let head = 0, size = 0;
  return {
    get size() {
      return size;
    },
    push(value) {
      if (size === capacity) throw new ViatomError14("capacity");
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
import {
  openCommandGatt as openCommandGatt2
} from "../command-gatt.js";
import { ViatomError as ViatomError15, viatomGatt as viatomGatt3 } from "../viatom-types.js";
import { viatomLinkOwners as owners3 } from "../viatom-ownership.js";
function createViatomCommandSession(input) {
  const o = {
    ...input,
    protocol: input.protocol ? { ...input.protocol } : viatomGatt3.oxy
  };
  if (typeof o.expectedDeviceId !== "string" || !o.expectedDeviceId || o.expectedDeviceId.length > 256 || [o.device, o.openLink].filter(Boolean).length !== 1 || typeof o.initialize !== "function" || o.openLink !== void 0 && typeof o.openLink !== "function" || typeof o.encode !== "function" || typeof o.matches !== "function" || typeof o.validate !== "function" || !o.decoder || typeof o.decoder.push !== "function" || o.onUnsolicited !== void 0 && typeof o.onUnsolicited !== "function")
    throw new ViatomError15("input");
  const timeout = viatomBound(o.timeoutMs ?? 5e3, 1, 3e5), closeTimeout = viatomBound(o.closeTimeoutMs ?? 2e3, 1, 3e4), pause = viatomBound(o.writePauseMs ?? 0, 0, 1e3), decoder = o.decoder, life = new AbortController(), pending = /* @__PURE__ */ new Set(), transformCapacity = viatomBound(o.maxPendingFrames ?? 32, 1, 4096), transformBudget = viatomBound(o.maxPendingBytes ?? 1048576, 1, 67108864), transforms = o.transformFrame ? createViatomQueue(transformCapacity) : void 0, sensitive = new Set(o.sensitiveCommands ?? []);
  if (o.transformFrame !== void 0 && (typeof o.transformFrame !== "function" || typeof o.frameBytes !== "function") || o.dispose !== void 0 && typeof o.dispose !== "function" || [...sensitive].some((n) => !Number.isInteger(n) || n < 0 || n > 255))
    throw new ViatomError15("input");
  let transforming = false, inFlightBytes = 0, pendingTransformFrames = 0, pendingTransformBytes = 0;
  if (o.signal?.aborted) throw new ViatomError15("aborted");
  let sequence = viatomBound(o.initialSequence ?? 0, 0, 254), link, owned = false, closed = false, busy = false, frames = 0, failure, closing, request;
  const normalize = (e) => e instanceof ViatomError15 ? e : new ViatomError15("transport");
  const check = () => {
    if (closed)
      throw failure ?? new ViatomError15(o.signal?.aborted ? "aborted" : "closed");
  };
  const track = (p) => {
    pending.add(p);
    void p.finally(() => pending.delete(p)).catch(() => {
    });
    return p;
  };
  const fail = (e) => {
    failure ??= e ? normalize(e) : new ViatomError15("transport");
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
            failure ??= new ViatomError15("deadline");
            reject(failure);
            void close();
          }, ms);
        }),
        new Promise((_, reject) => {
          cancelled = () => reject(
            failure ?? new ViatomError15(o.signal?.aborted ? "aborted" : "closed")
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
      if (!o.matches(stamped, r.sequence)) throw new ViatomError15("ownership");
      o.validate(stamped);
      request = void 0;
      r.resolve(stamped);
    } else if (!o.onUnsolicited?.(stamped)) throw new ViatomError15("ownership");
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
      if (!Number.isSafeInteger(receivedTimeMs)) throw new ViatomError15("input");
      parsed = decoder.push(bytes, channel);
      for (const frame of parsed) {
        frames++;
        const stamped = { ...frame, receivedTimeMs };
        if (transforms) {
          const charge = o.frameBytes(stamped);
          if (!Number.isSafeInteger(charge) || charge < 1)
            throw new ViatomError15("input");
          if (pendingTransformFrames >= transformCapacity || charge > transformBudget - pendingTransformBytes)
            throw new ViatomError15("capacity");
          transforms.push({ frame: stamped, bytes: charge });
          pendingTransformFrames++;
          pendingTransformBytes += charge;
        } else deliver(stamped);
      }
      if (transforms) void drainTransforms();
      if ((o.rejectPartialWithoutRequest ?? true) && !request && decoder.bufferedBytes)
        throw new ViatomError15("ownership");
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
          reject(failure ?? new ViatomError15("closed"));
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
    if (request) throw new ViatomError15("busy");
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
    if (request) throw new ViatomError15("busy");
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
          Error: ViatomError15
        },
        life.signal,
        fail
      ));
      if (closed) {
        if (candidate && typeof candidate.close === "function" && !owners3.has(candidate))
          await candidate.close();
        throw new ViatomError15("closed");
      }
      return candidate;
    });
    if (!link || typeof link !== "object" || typeof link.close !== "function")
      throw new ViatomError15("input");
    if (owners3.has(link)) throw new ViatomError15("ownership");
    owners3.add(link);
    owned = true;
    if (typeof link.subscribe !== "function" || typeof link.write !== "function" || typeof link.closed !== "boolean")
      throw new ViatomError15("input");
    if (link.closed) throw new ViatomError15("ownership");
    if (link.id !== o.expectedDeviceId) throw new ViatomError15("ownership");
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
      failure ?? new ViatomError15(o.signal?.aborted ? "aborted" : "closed")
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
    if (busy) throw new ViatomError15("busy");
    busy = true;
    const cancelled = () => fail(new ViatomError15("aborted"));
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

// src/integrations/viatom/oxy-s3/codec.ts
import { ViatomError as ViatomError16 } from "../viatom-types.js";
function viatomS3StreamMask(s) {
  const keys = ["parameters", "wave", "ppg", "accelerometer"];
  if (!s || typeof s !== "object" || Array.isArray(s) || Object.keys(s).length !== 4 || !keys.every((k) => Object.hasOwn(s, k) && typeof s[k] === "boolean"))
    throw new ViatomError16("input");
  return keys.reduce((mask, k, i) => mask | (s[k] ? 1 << i : 0), 0);
}
function decodeViatomS3Info(input) {
  const raw = viatomBytes(input, 38), { projectId, ...fields } = readViatomInfo38(raw, "sdk-utf8");
  return {
    ...fields,
    family: "oxy-s3",
    headerProfile: "oxy-s3-info38-sdk139",
    serialLengthRaw: raw[37],
    reserved18To19: raw.subarray(18, 20),
    reserved33To36: raw.subarray(33, 37),
    extensions: raw.subarray(38 + fields.serialBytes.length)
  };
}
function decodeViatomS3Data(command, input) {
  const raw = viatomBytes(input), d = new DataView(raw.buffer, raw.byteOffset, raw.byteLength), u32 = (p) => d.getUint32(p, true);
  if (command === 17) {
    if (raw.length < 15) throw new ViatomError16("format");
    const iv = raw[14];
    return {
      kind: "parameters",
      durationRaw: u32(0),
      durationSdkSigned: d.getInt32(0, true),
      runStatus: raw[4],
      sensorState: raw[5],
      spo2: raw[6],
      perfusionIndexRaw: raw[7],
      perfusionIndexPercent: raw[7] / 10,
      pulseRate: d.getUint16(8, true),
      flagsRaw: raw[10],
      flagBit0: raw[10] & 1,
      motion: raw[11],
      batteryState: raw[12],
      batteryPercent: raw[13],
      intervalFlagsRaw: iv,
      invalidIvState: iv & 3,
      spo2IvState: iv >> 2 & 3,
      hrIvState: iv >> 4 & 3,
      vectorIvState: iv >> 6,
      sleep: raw.length < 80 ? null : {
        startTimestampRaw: u32(28),
        endTimestampRaw: u32(32),
        awakeDurationRaw: u32(36),
        deepDurationRaw: u32(40),
        lightDurationRaw: u32(44),
        totalDurationRaw: u32(48),
        wakeCountRaw: raw[52],
        quietRaw: raw[68],
        sleepStateRaw: raw[69],
        clockBasis: "native-words",
        interpretation: "vendor-summary"
      },
      raw
    };
  }
  if (command === 18) {
    if (raw.length < 6) throw new ViatomError16("format");
    const count = d.getUint16(4, true);
    if (raw.length !== 6 + count) throw new ViatomError16("format");
    const values = raw.subarray(6), marker = new Uint8Array(count), sdkDisplayValues = new Uint8Array(count), sdkInvertedValues = new Int16Array(count);
    for (let i = 0; i < count; i++) {
      let value = values[i];
      marker[i] = value === 156 ? 1 : 0;
      if (value === 156 && count > 1)
        value = i === 0 ? values[1] : i === count - 1 ? values[i - 1] : Math.floor((values[i - 1] + values[i + 1]) / 2);
      sdkDisplayValues[i] = value;
      sdkInvertedValues[i] = 127 - value;
    }
    return {
      kind: "wave",
      sourceOffset: u32(0),
      offsetSdkSigned: d.getInt32(0, true),
      count,
      values,
      marker,
      sdkDisplayValues,
      sdkInvertedValues,
      unit: "native-count",
      sampleRateHz: null,
      continuity: "not-established",
      raw
    };
  }
  if (command === 19)
    return {
      kind: "ppg",
      ...readViatomOpticalRows(raw),
      unit: "native-count",
      nominalSampleRateHz: null,
      cadenceVerified: false,
      continuity: "not-established",
      raw
    };
  if (command === 20) {
    if (raw.length < 2) throw new ViatomError16("format");
    const count = d.getUint16(0, true);
    if (raw.length !== 2 + count * 6) throw new ViatomError16("format");
    const x = new Int16Array(count), y = new Int16Array(count), z = new Int16Array(count);
    for (let i = 0, p = 2; i < count; i++, p += 6) {
      x[i] = d.getInt16(p, true);
      y[i] = d.getInt16(p + 2, true);
      z[i] = d.getInt16(p + 4, true);
    }
    return {
      kind: "accelerometer",
      count,
      x,
      y,
      z,
      unit: "native-count",
      sampleRateHz: null,
      calibration: "not-established",
      raw
    };
  }
  throw new ViatomError16("unsupported");
}

// src/integrations/viatom/oxy-auto/native.ts
function snapshotViatomAutomatic(input, policy) {
  if (!input || input.profile !== policy.profile || input.model !== policy.model || typeof input.expectedDeviceId !== "string" || !input.expectedDeviceId || input.expectedDeviceId.length > 256 || [input.device, input.openLink].filter(Boolean).length !== 1 || input.openLink !== void 0 && typeof input.openLink !== "function" || !["echo-request", "preserve"].includes(input.responseCounter))
    throw new ViatomError17("input");
  const max = viatomBound(input.maxPayloadBytes ?? 8192, 38, 65535), expectedInfoPayload = viatomBytes(
    input.expectedInfoPayload,
    38,
    Math.min(max, 8192)
  );
  const known = decodeViatomS3Info(expectedInfoPayload);
  if (!known.serialBytes.length) throw new ViatomError17("input");
  if (input.streams !== void 0) viatomS3StreamMask(input.streams);
  viatomBound(input.maxBufferedFrames ?? 128, 1, 4096);
  viatomBound(input.maxBufferedBytes ?? 1048576, 1, 67108864);
  viatomBound(input.timeoutMs ?? 5e3, 1, 3e5);
  viatomBound(input.closeTimeoutMs ?? 2e3, 1, 3e4);
  viatomBound(input.writePauseMs ?? 0, 0, 1e3);
  return {
    ...input,
    source: createSource({ ...input.source, deviceId: input.expectedDeviceId }),
    expectedInfoPayload,
    streams: input.streams ? { ...input.streams } : void 0
  };
}
var equal = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
function dataBytes(d) {
  return d.raw.byteLength + (d.kind === "wave" ? d.count * 4 : d.kind === "ppg" ? d.count * 9 : d.kind === "accelerometer" ? d.count * 6 : 0);
}
function createViatomAutomatic(input, policy, hooks) {
  const o = snapshotViatomAutomatic(input, policy), known = decodeViatomS3Info(o.expectedInfoPayload), decoder = policy.createDecoder?.(o.maxPayloadBytes) ?? createViatomDecoder(policy.family, o.maxPayloadBytes), queue = createViatomQueue(o.maxBufferedFrames ?? 128), budget = o.maxBufferedBytes ?? 1048576;
  let info, infoResponse, lastAcknowledgedMask = null, retainedBytes = 0, received = 0, delivered = 0, discarded = 0, closing;
  const indexes = { parameters: 0, wave: 0, ppg: 0, accelerometer: 0 };
  const clear = () => {
    discarded += queue.clear();
    retainedBytes = 0;
  };
  const pin = (frame) => {
    const next = decodeViatomS3Info(frame.decodedPayload ?? frame.payload);
    if (next.hardware !== known.hardware || !equal(next.firmware, known.firmware) || !equal(next.bootloader, known.bootloader) || !equal(next.branchBytes, known.branchBytes) || next.fileVersion !== known.fileVersion || next.deviceType !== known.deviceType || !equal(next.protocolBytes, known.protocolBytes) || next.serialLengthRaw !== known.serialLengthRaw || !equal(next.serialBytes, known.serialBytes))
      throw new ViatomError17("ownership");
    info = {
      ...next,
      family: policy.family,
      headerProfile: `${policy.family}-info38-sdk139`
    };
    infoResponse = frame;
    return { data: structuredClone(info), frame: structuredClone(frame) };
  };
  const session = createViatomCommandSession({
    ...o,
    device: policy.openLink ? void 0 : o.device,
    openLink: policy.openLink ? (signal, fail) => policy.openLink(o, signal, fail) : o.openLink,
    protocol: policy.gatt,
    decoder,
    transformFrame: hooks?.transformFrame,
    frameBytes: hooks?.transformFrame ? (frame) => frame.raw.byteLength + frame.payload.byteLength : void 0,
    maxPendingFrames: hooks?.maxPendingFrames,
    maxPendingBytes: hooks?.maxPendingBytes,
    sensitiveCommands: hooks?.sensitiveCommands,
    dispose: hooks?.dispose,
    encode: (command, sequence, body) => hooks?.encode ? hooks.encode(command, sequence, body) : policy.encode ? policy.encode(command, sequence, body) : encodeViatomRequest(policy.family, command, sequence, body),
    matches: (f, seq) => policy.matches ? policy.matches(f, seq, o.responseCounter) : o.responseCounter === "preserve" || f.sequence === seq,
    validate: (f) => {
      if (policy.validate) {
        policy.validate(f);
        return;
      }
      if (f.status !== 1)
        throw new ViatomError17(
          f.status === 242 ? "access-required" : "device",
          f.status
        );
    },
    rejectPartialWithoutRequest: false,
    onUnsolicited: (frame) => {
      if (![17, 18, 19, 20].includes(frame.command)) return false;
      const data = decodeViatomS3Data(
        frame.command,
        frame.decodedPayload ?? frame.payload
      ), bytes = frame.raw.byteLength + frame.payload.byteLength + (frame.decodedPayload?.byteLength ?? 0) + dataBytes(data);
      if (bytes > budget - retainedBytes) throw new ViatomError17("capacity");
      const startIndex = indexes[data.kind], count = data.kind === "parameters" ? 1 : data.count;
      queue.push({
        bytes,
        reading: {
          kind: policy.family,
          source: o.source,
          data,
          frame,
          receivedTimeMs: frame.receivedTimeMs,
          index: received,
          startIndex,
          clock: { kind: "utc-ms", timeMs: frame.receivedTimeMs },
          clockBasis: "host-receipt"
        }
      });
      retainedBytes += bytes;
      received++;
      indexes[data.kind] += count;
      return true;
    },
    initialize: async (exchange) => {
      if (hooks?.initialize)
        await hooks.initialize(exchange, pin, {
          signal: session.signal,
          bounded: session.bounded,
          check: session.check
        });
      else
        pin(
          await exchange(
            policy.infoCommand ?? 225,
            void 0,
            policy.infoSequence
          )
        );
      if (o.streams !== void 0) {
        const mask = viatomS3StreamMask(o.streams);
        await exchange(16, Uint8Array.of(mask));
        lastAcknowledgedMask = mask;
      }
    }
  });
  session.signal.addEventListener("abort", clear, { once: true });
  if (session.signal.aborted) clear();
  return Object.freeze({
    ready: session.ready,
    get closed() {
      return session.closed;
    },
    metadata() {
      session.check();
      if (!info || !infoResponse) throw new ViatomError17("busy");
      return {
        family: policy.family,
        profile: o.profile,
        model: o.model,
        sdkModelId: policy.sdkModelId,
        source: o.source,
        info: structuredClone(info),
        infoResponse: structuredClone(infoResponse),
        identity: "stable-info-fields",
        lastAcknowledgedMask,
        automaticClockSync: false,
        automaticPolling: false,
        nativeContinuity: "not-established"
      };
    },
    getInfo: () => session.operation(
      async () => pin(
        await session.exchange(
          policy.infoCommand ?? 225,
          void 0,
          policy.infoSequence
        )
      )
    ),
    setStreaming: (streams) => {
      let mask, snapshot;
      try {
        mask = viatomS3StreamMask(streams);
        snapshot = { ...streams };
      } catch (e) {
        return Promise.reject(e);
      }
      return session.operation(async () => {
        const frame = await session.exchange(16, Uint8Array.of(mask));
        lastAcknowledgedMask = mask;
        return { mask, streams: snapshot, frame };
      });
    },
    async read() {
      await session.ready;
      session.check();
      const slot = queue.shift();
      if (!slot) return null;
      retainedBytes -= slot.bytes;
      delivered++;
      return slot.reading;
    },
    stats: () => ({
      ...session.stats(),
      queuedFrames: queue.size,
      retainedBytes,
      receivedPushFrames: received,
      deliveredPushFrames: delivered,
      pendingBytes: decoder.bufferedBytes
    }),
    close() {
      if (closing) return closing;
      const partialBytes = decoder.bufferedBytes;
      clear();
      return closing = session.close().then((r) => ({
        ...r,
        nativeAcquisitionStopped: false,
        discardedFrames: discarded,
        partialBytes
      }));
    }
  });
}

// src/integrations/viatom/oxy2-models/automatic/native.ts
function oxy2AutomaticPolicy(input) {
  if (!input || input.profile !== "oxy2-automatic-sdk139-plaintext" || !Object.hasOwn(viatomOxy2ModelProfiles, input.model) || [
    "family",
    "fileAccess",
    "hid",
    "waveform",
    "expectedSerial",
    "expectedInfo",
    "createCipher"
  ].some((k) => Object.hasOwn(input, k)))
    throw new ViatomError18("input");
  const model = viatomOxy2ModelProfiles[input.model];
  return Object.freeze({
    profile: "oxy2-automatic-sdk139-plaintext",
    model: input.model,
    sdkModelId: model.sdkModelId,
    family: "oxy2",
    gatt: model.gatt
  });
}
function createViatomOxy2Automatic(input) {
  return createViatomAutomatic(input, oxy2AutomaticPolicy(input));
}

// src/integrations/viatom/oxy-auto/device.ts
import { ViatomError as ViatomError19 } from "../viatom-types.js";
function viatomAutomaticDevice(mapping, input, policy, open) {
  if (!mapping || !Object.keys(mapping).length || Object.entries(mapping).some(
    ([k, v]) => ![
      "oxygenSaturation",
      "heartRate",
      "ppg",
      "accelerometer",
      "sleep",
      "activity",
      "events",
      "profile"
    ].includes(k) || v !== true && !(k === "ppg" && v === "raw-optical")
  ))
    throw new ViatomError19("input");
  const o = snapshotViatomAutomatic(input, policy), selected = { ...mapping }, routes = Object.fromEntries(
    Object.keys(mapping).map((k) => [
      k,
      {
        read: async (c) => k === "profile" ? {
          kind: "profile",
          profile: c.metadata()
        } : c.read(),
        select: (r) => {
          if ("profile" in r) return r.profile;
          const d = r.data;
          if (k === "oxygenSaturation" || k === "heartRate") {
            if (d.kind !== "parameters") return;
            const oxy = k === "oxygenSaturation";
            return {
              values: oxy ? Uint8Array.of(d.spo2) : Uint16Array.of(d.pulseRate),
              unit: oxy ? "%" : "bpm",
              parameters: d,
              validity: "native-flags",
              clockBasis: "host-receipt"
            };
          }
          if (k === "ppg")
            return d.kind === (selected.ppg === "raw-optical" ? "ppg" : "wave") ? d : void 0;
          if (k === "accelerometer")
            return d.kind === "accelerometer" ? d : void 0;
          if (k === "sleep")
            return d.kind === "parameters" ? d.sleep ?? void 0 : void 0;
          if (k === "activity")
            return d.kind === "parameters" ? d : void 0;
          if (k === "events")
            return {
              data: {
                events: [
                  {
                    clock: r.clock,
                    code: {
                      system: `viatom/${policy.family}-message`,
                      value: r.frame.command
                    },
                    channel: d.kind
                  }
                ]
              },
              raw: [r],
              done: false
            };
        }
      }
    ])
  );
  return pullDevice({
    id: `viatom:${policy.family}`,
    transport: o.source.transport,
    routes,
    connect: (_input, signal) => open ? open(o, signal) : createViatomAutomatic({ ...o, signal }, policy),
    maxSkippedReadings: 4096
  });
}

// src/integrations/viatom/oxy2-models/automatic/device.ts
function viatomOxy2AutomaticDevice(mapping, input) {
  return viatomAutomaticDevice(mapping, input, oxy2AutomaticPolicy(input));
}

// src/integrations/viatom/oxy2-models/encrypted/native.ts
import { ViatomError as ViatomError20 } from "../viatom-types.js";
var commands = Object.freeze([16, 17, 18, 19, 20, 225]);
function oxy2EncryptedPolicy(input) {
  if (!input || input.profile !== "oxy2-automatic-sdk139-key-reply" || !Object.hasOwn(viatomOxy2ModelProfiles, input.model) || [
    "family",
    "fileAccess",
    "hid",
    "waveform",
    "expectedSerial",
    "expectedInfo",
    "createCipher"
  ].some((k) => Object.hasOwn(input, k)))
    throw new ViatomError20("input");
  return Object.freeze({
    profile: input.profile,
    model: input.model,
    sdkModelId: viatomOxy2ModelProfiles[input.model].sdkModelId,
    family: "oxy2",
    gatt: viatomOxy2ModelProfiles[input.model].gatt
  });
}
function snapshotOxy2Encrypted(input) {
  const o = snapshotViatomAutomatic(input, oxy2EncryptedPolicy(input)), a = input.authentication;
  if (!a || typeof a !== "object" || Array.isArray(a) || typeof a.createCipher !== "function" || !["sdk-bit-shifts", "desktop-u32le"].includes(a.authEncoding) || !a.transport || Object.keys(a).some(
    (k) => ![
      "authEncoding",
      "transport",
      "createCipher",
      "authTimeoutMs",
      "unixSeconds",
      "serialPrefix",
      "encryptedReplyCommands"
    ].includes(k)
  ))
    throw new ViatomError20("input");
  const selected = a.encryptedReplyCommands ?? [225, 17, 18, 19, 20];
  if (!Array.isArray(selected) || selected.length > commands.length || new Set(selected).size !== selected.length || selected.some((n) => !commands.includes(n)))
    throw new ViatomError20("input");
  viatomBound(a.authTimeoutMs ?? 1e3, 1, 1e4);
  viatomBound(input.maxPendingCipherFrames ?? 32, 1, 4096);
  viatomBound(input.maxPendingCipherBytes ?? 1048576, 1, 67108864);
  const info = decodeViatomS3Info(o.expectedInfoPayload);
  if (info.branchBytes.some((b) => b < 32 || b > 126))
    throw new ViatomError20("input");
  if (selected.includes(225) && Math.ceil((o.expectedInfoPayload.length + 1) / 16) * 16 > (o.maxPayloadBytes ?? 8192))
    throw new ViatomError20("input");
  encodeViatomOxy2Auth(
    a.unixSeconds ?? Math.floor(Date.now() / 1e3),
    a.serialPrefix,
    a.authEncoding
  ).fill(0);
  const transport = typeof a.transport === "function" ? a.transport : validateViatomTransport(a.transport, o.expectedDeviceId);
  return {
    ...o,
    authentication: {
      ...a,
      transport,
      encryptedReplyCommands: [
        ...selected
      ]
    },
    maxPendingCipherFrames: input.maxPendingCipherFrames,
    maxPendingCipherBytes: input.maxPendingCipherBytes
  };
}
function createViatomOxy2EncryptedAutomatic(input) {
  const o = snapshotOxy2Encrypted(input), a = o.authentication, encrypted = new Set(a.encryptedReplyCommands), max = o.maxPayloadBytes ?? 8192;
  let owner, phase = "initial-info", security;
  const hooks = {
    sensitiveCommands: [255],
    maxPendingFrames: o.maxPendingCipherFrames,
    maxPendingBytes: o.maxPendingCipherBytes,
    async encode(command, sequence, body) {
      let payload = body;
      if (phase === "active" && body.length) {
        const provider = owner?.provider;
        if (!provider) throw new ViatomError20("closed");
        payload = viatomBytes(await owner.encrypt(body.slice()), 16, max);
        if (payload.length !== Math.ceil((body.length + 1) / 16) * 16)
          throw new ViatomError20("format");
      }
      return encodeViatomRequest("oxy2", command, sequence, payload);
    },
    async transformFrame(frame) {
      if (frame.command === 255) {
        if (phase !== "await-key") {
          frame.payload.fill(0);
          frame.raw.fill(0);
          throw new ViatomError20("access-required");
        }
        return frame;
      }
      if (phase === "initial-info") {
        if (frame.command !== 225) throw new ViatomError20("access-required");
        return frame;
      }
      if (phase !== "active") throw new ViatomError20("access-required");
      if (!encrypted.has(frame.command) || !frame.payload.length) return frame;
      if (frame.payload.length % 16) throw new ViatomError20("format");
      const provider = owner?.provider;
      if (!provider) throw new ViatomError20("closed");
      const decodedPayload = viatomBytes(
        await owner.decrypt(frame.payload.slice()),
        Math.max(0, frame.payload.length - 16),
        frame.payload.length - 1
      );
      return { ...frame, decodedPayload, cipher: "aes-128-ecb-pkcs7" };
    },
    async initialize(exchange, pin, context) {
      owner = createViatomCipherOwner({
        signal: context.signal,
        maxPayloadBytes: max
      });
      pin(await exchange(225));
      const observe = a.transport;
      const transport = validateViatomTransport(
        typeof observe === "function" ? await context.bounded(
          async () => observe({ deviceId: o.expectedDeviceId, signal: context.signal })
        ) : observe,
        o.expectedDeviceId
      );
      const token = encodeViatomOxy2Auth(
        a.unixSeconds ?? Math.floor(Date.now() / 1e3),
        a.serialPrefix,
        a.authEncoding
      );
      let auth, key;
      phase = "await-key";
      try {
        auth = await context.bounded(
          async () => exchange(255, token),
          a.authTimeoutMs ?? 1e3
        );
        key = decodeViatomOxy2KeyReply(auth.payload);
        await context.bounded(async () => {
          const material = key;
          key = void 0;
          await owner.open(material, a.createCipher);
        });
        context.check();
        phase = "active";
        pin(await exchange(225));
        security = {
          mode: "key-reply",
          auth: "key-reply-observed",
          cipher: "aes-128-ecb-pkcs7",
          authEncoding: a.authEncoding,
          encryptedReplyCommands: [...a.encryptedReplyCommands ?? []],
          transport: { ...transport, kind: "ble" },
          completedTimeMs: Date.now()
        };
      } finally {
        token.fill(0);
        auth?.payload.fill(0);
        auth?.raw.fill(0);
        key?.fill(0);
      }
    },
    async dispose() {
      await owner?.close();
      return owner?.closedReceipt !== false;
    }
  };
  const c = createViatomAutomatic(o, oxy2EncryptedPolicy(o), hooks);
  let closing;
  return Object.freeze({
    ...c,
    get closed() {
      return c.closed;
    },
    metadata() {
      const metadata = c.metadata();
      if (!security) throw new ViatomError20("busy");
      return { ...metadata, security: structuredClone(security) };
    },
    stats() {
      const stats = c.stats();
      return {
        ...stats,
        pendingTransformFrames: stats.pendingTransformFrames ?? 0,
        pendingTransformBytes: stats.pendingTransformBytes ?? 0
      };
    },
    close() {
      return closing ??= c.close().then((r) => ({ ...r, cipherClosed: owner?.closedReceipt ?? null }));
    }
  });
}

// src/integrations/viatom/oxy2-models/encrypted/device.ts
function viatomOxy2EncryptedAutomaticDevice(mapping, input) {
  const o = snapshotOxy2Encrypted(input);
  return viatomAutomaticDevice(
    mapping,
    o,
    oxy2EncryptedPolicy(o),
    (prepared, signal) => createViatomOxy2EncryptedAutomatic({
      ...o,
      source: prepared.source,
      expectedInfoPayload: prepared.expectedInfoPayload,
      signal
    })
  );
}

// src/integrations/viatom/oxy2-models/ppg-recording.ts
import { ViatomError as ViatomError22 } from "../viatom-types.js";

// src/integrations/viatom/native-word-file.ts
import { ViatomError as ViatomError21 } from "../viatom-types.js";
var utf8 = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
function viatomNativeWordWidth(b) {
  if (b.length < 138) throw new ViatomError21("format");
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
  if (raw.length % wordBytes) throw new ViatomError21("format");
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

// src/integrations/viatom/oxy2-models/ppg-recording.ts
function oxy2PpgRecordPolicy(o) {
  if (!o || o.profile !== "oxy2-sdk139-ppg138") throw new ViatomError22("input");
  return {
    ...o,
    expectedVersion: viatomBound(o.expectedVersion, 0, 255),
    expectedType: viatomBound(o.expectedType, 0, 255),
    maxBytes: viatomBound(o.maxBytes ?? 4194304, 138, 67108864),
    maxWords: viatomBound(o.maxWords ?? 2e6, 0, 8e6)
  };
}
function openViatomOxy2PpgRecording(input, options) {
  const p = oxy2PpgRecordPolicy(options);
  if (!(input instanceof Uint8Array)) throw new ViatomError22("input");
  if (input.length < 138) throw new ViatomError22("format");
  if (input.length > p.maxBytes) throw new ViatomError22("capacity");
  if (input[0] !== p.expectedVersion || input[1] !== p.expectedType)
    throw new ViatomError22("format");
  const wordBytes = viatomNativeWordWidth(input), words = (input.length - 138) / wordBytes;
  if (!Number.isInteger(words)) throw new ViatomError22("format");
  if (words > p.maxWords) throw new ViatomError22("capacity");
  const raw = viatomBytes(input, 138, p.maxBytes), config = decodeViatomNativeWordConfig(raw), metadata = {
    profile: p.profile,
    version: raw[0],
    fileType: raw[1],
    bytes: raw.length,
    words,
    header: raw.slice(0, 138),
    config,
    timeRawSeconds: new DataView(raw.buffer).getUint32(12, true),
    clockBasis: "native-seconds-unresolved",
    sampleRateHz: null,
    durationSeconds: null,
    integrity: "unverified"
  };
  let position = 0, closed = false;
  const check = () => {
    if (closed) throw new ViatomError22("closed");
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
      const n = viatomBound(requested, 1, 4096), start = position, count = Math.min(n, words - position);
      position += count;
      return {
        start,
        count,
        done: position === words,
        ppg: readViatomNativeWords(
          raw.slice(138 + start * wordBytes, 138 + position * wordBytes),
          wordBytes,
          start
        )
      };
    }
  };
}

// src/integrations/viatom/oxy2-models/ppg-recording-device.ts
import { ViatomError as ViatomError23 } from "../viatom-types.js";
function viatomOxy2PpgRecordingDevice(mapping, input) {
  const policy = oxy2PpgRecordPolicy(input);
  if (!mapping || !Object.keys(mapping).length || Object.entries(mapping).some(
    ([k, v]) => !["ppg", "profile"].includes(k) || v !== true
  ) || typeof input.open !== "function")
    throw new ViatomError23("input");
  const source = createSource(input.source), open = input.open, batch = viatomBound(input.batchWords ?? 256, 1, 4096);
  const routes = Object.fromEntries(
    Object.keys(mapping).map((k) => [
      k,
      {
        read: async (c) => k === "profile" ? { source, metadata: c.metadata(), kind: "ppg-recording-profile" } : {
          source,
          metadata: c.metadata(),
          kind: "ppg-recording",
          block: c.readBlock(batch)
        },
        select: (r) => k === "profile" ? r.metadata : r.kind === "ppg-recording" && r.block.count ? r.block.ppg : void 0
      }
    ])
  );
  return pullDevice({
    id: "viatom:oxy2-stored-ppg",
    transport: source.transport,
    routes,
    connect: async (_values, signal) => {
      const bytes = await open(signal);
      if (signal.aborted) throw new ViatomError23("aborted");
      return openViatomOxy2PpgRecording(bytes, policy);
    },
    isDone: (r) => r.kind === "ppg-recording" && r.block.done
  });
}
export {
  ViatomError24 as ViatomError,
  createViatomOxy2Automatic,
  createViatomOxy2EncryptedAutomatic,
  createViatomOxy2Model,
  decodeViatomOxy2Ppg,
  openViatomOxy2PpgRecording,
  viatomGatt4 as viatomGatt,
  viatomOxy2AutomaticDevice,
  viatomOxy2EncryptedAutomaticDevice,
  viatomOxy2ModelDevice,
  viatomOxy2ModelProfiles,
  viatomOxy2PpgRecordingDevice
};
