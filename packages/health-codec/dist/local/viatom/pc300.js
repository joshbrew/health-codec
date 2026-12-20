// src/local/viatom/pc300.ts
import { ViatomError as ViatomError10 } from "../viatom-types.js";

// src/integrations/viatom/sdk-text.ts
function viatomSdkSignedByteText(bytes) {
  return Array.from(
    bytes,
    (n) => String.fromCharCode(n < 128 ? n : n + 65280)
  ).join("");
}

// src/integrations/viatom/pc300/codec.ts
import { ViatomError as ViatomError5 } from "../viatom-types.js";

// src/integrations/viatom/codec.ts
import {
  ViatomError
} from "../viatom-types.js";
var viatomBound = (n, min, max) => {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new ViatomError("input");
  return n;
};
function viatomBytes(input, min = 0, max = 65535) {
  if (!(input instanceof Uint8Array) || typeof SharedArrayBuffer !== "undefined" && input.buffer instanceof SharedArrayBuffer)
    throw new ViatomError("input");
  if (input.length < min || input.length > max)
    throw new ViatomError("capacity");
  return new Uint8Array(input);
}

// src/integrations/viatom/five-byte-wave.ts
function projectViatomByteWave(raw, count = raw.length) {
  const sourceSamples = raw.slice(0, count);
  return {
    sourceSamples,
    samples: sourceSamples.map((n) => n & 127),
    highBits: sourceSamples.map((n) => n >>> 7),
    extensions: raw.slice(count)
  };
}

// src/integrations/viatom/pc-oximetry/codec.ts
import { ViatomError as ViatomError3 } from "../viatom-types.js";

// src/integrations/viatom/pc80/codec.ts
import { ViatomError as ViatomError2 } from "../viatom-types.js";
function viatomPc80Crc8(bytes) {
  if (!(bytes instanceof Uint8Array)) throw new ViatomError2("input");
  let crc = 0;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = crc & 1 ? crc >>> 1 ^ 140 : crc >>> 1;
  }
  return crc;
}

// src/integrations/viatom/pc-oximetry/codec.ts
function encodePcOximetryFrame(type, message, input = new Uint8Array()) {
  type = viatomBound(type, 0, 255);
  message = viatomBound(message, 0, 255);
  const body = viatomBytes(input, 0, 253), raw = new Uint8Array(body.length + 6);
  raw.set([170, 85, type, body.length + 2, message]);
  raw.set(body, 5);
  raw[raw.length - 1] = viatomPc80Crc8(raw.subarray(0, -1));
  return raw;
}
function createPcOximetryDecoder(family) {
  const scratch = new Uint8Array(259);
  let used = 0, need = 6, failed = false, frames = 0, ended = false;
  return {
    push(input) {
      if (failed || ended) throw new ViatomError3("closed");
      try {
        const bytes = viatomBytes(input, 0, 1048576), out = [];
        for (const byte of bytes) {
          if (used === 0 && byte !== 170 || used === 1 && byte !== 85)
            throw new ViatomError3("format");
          scratch[used++] = byte;
          if (used === 4) {
            if (scratch[3] < 2) throw new ViatomError3("format");
            need = 4 + scratch[3];
          }
          if (used === need) {
            if (out.length === 256) throw new ViatomError3("capacity");
            const raw = scratch.slice(0, need);
            if (viatomPc80Crc8(raw.subarray(0, -1)) !== raw[need - 1])
              throw new ViatomError3("format");
            out.push({
              family,
              command: raw[2] << 8 | raw[4],
              typeRaw: raw[2],
              messageRaw: raw[4],
              lengthRaw: raw[3],
              payload: raw.slice(5, -1),
              raw
            });
            frames++;
            used = 0;
            need = 6;
          }
        }
        return out;
      } catch (e) {
        failed = true;
        throw e;
      }
    },
    get bufferedBytes() {
      return used;
    },
    /** Erase retained partial bytes and reset the bounded parser for explicit reuse. */
    reset() {
      scratch.fill(0);
      used = 0;
      need = 6;
      failed = false;
      frames = 0;
      ended = false;
    },
    finish() {
      if (failed || ended) throw new ViatomError3("closed");
      if (used) {
        failed = true;
        throw new ViatomError3("format");
      }
      ended = true;
      return { frames };
    }
  };
}

// src/integrations/viatom/pc-oximetry/module.ts
function createViatomModuleDecoder(family) {
  const d = createPcOximetryDecoder(family);
  return {
    get bufferedBytes() {
      return d.bufferedBytes;
    },
    reset: () => d.reset(),
    finish: () => d.finish(),
    push(bytes) {
      return d.push(bytes).map((f) => ({
        family,
        command: f.typeRaw,
        parameterRaw: f.messageRaw,
        declaredLength: f.lengthRaw,
        payload: f.payload,
        raw: f.raw
      }));
    }
  };
}

// src/integrations/viatom/packed-bp.ts
import { ViatomError as ViatomError4 } from "../viatom-types.js";
function projectViatomPackedBp(raw) {
  if (raw.length < 5) throw new ViatomError4("format");
  return {
    kind: "blood-pressure",
    raw,
    systolicRaw: (raw[0] & 127) << 8 | raw[1],
    meanRaw: raw[2],
    diastolicRaw: raw[3],
    pulseRate: raw[4],
    flagsRaw: raw[0],
    irregularPulseRaw: raw[0] >>> 7,
    extensions: raw.slice(5),
    pressureUnit: "unestablished"
  };
}

// src/integrations/viatom/pc300/codec.ts
var createViatomPc300Decoder = () => createViatomModuleDecoder("pc300");
var pc300RequestTable = {
  identity: [255, 1],
  "native-id": [255, 16],
  "info-ff02": [255, 2],
  "info-ff04": [255, 4],
  "ecg-status": [49, 2],
  "bp-mode-read": [64, 3],
  "bp-mode-write": [64, 3],
  "temp-mode-read": [114, 3],
  "temp-mode-write": [114, 2],
  "glucometer-type": [228, 1],
  "ecg-start": [48, 1],
  "ecg-stop": [48, 2],
  "bp-start": [64, 1],
  "bp-stop": [64, 2],
  "ecg-digit": [48, 5]
};
function encodeViatomPc300Request(operation, value) {
  if (!Object.hasOwn(pc300RequestTable, operation))
    throw new ViatomError5("input");
  let body = new Uint8Array();
  if (operation === "bp-mode-read") body = Uint8Array.of(16);
  else if (operation === "bp-mode-write" || operation === "temp-mode-write" || operation === "ecg-digit") {
    const allowed = operation === "bp-mode-write" ? [0, 1, 2] : operation === "temp-mode-write" ? [17, 18, 33, 34, 49, 50, 65, 66] : [0, 1];
    if (typeof value !== "number" || !allowed.includes(value))
      throw new ViatomError5("input");
    body = Uint8Array.of(value);
  } else if (value !== void 0) throw new ViatomError5("input");
  if (operation === "bp-mode-read" && value !== void 0)
    throw new ViatomError5("input");
  const [command, selector] = pc300RequestTable[operation];
  return encodePcOximetryFrame(command, selector, body);
}
var version = (n) => `${n >>> 4}.${n & 15}`;
var fold = (raw) => {
  let signed = 0;
  for (let i = 0; i < raw.length; i++) signed |= raw[i] << (i * 8 & 31);
  return { valueRaw: signed >>> 0, sdkValueSigned: signed };
};
function decodeViatomPc300Info(input) {
  const raw = viatomBytes(input, 0, 253);
  if (raw.length < 2) throw new ViatomError5("format");
  const hardware = raw.length === 4 ? 2 : 1, softwareBytes = raw.slice(0, hardware), batteryOffset = hardware + 1, flags = raw.length > batteryOffset ? raw[batteryOffset] : void 0, level = flags === void 0 ? void 0 : flags & 15;
  return {
    kind: "info",
    raw,
    softwareBytes,
    hardwareByte: raw[hardware],
    softwareVersion: Array.from(softwareBytes, version).join("."),
    hardwareVersion: version(raw[hardware]),
    versionEncoding: "decimal-nibble-text",
    ...flags === void 0 ? {} : { flagsRaw: flags, batteryLevelRaw: level, chargingRaw: flags >>> 4 },
    batteryPercentRange: level !== void 0 && level < 4 ? [level * 25, (level + 1) * 25] : null,
    extensions: raw.slice(
      flags === void 0 ? hardware + 1 : batteryOffset + 1
    )
  };
}
function decodeViatomPc300Ecg(input) {
  const raw = viatomBytes(input, 0, 253);
  if (raw.length < 53) throw new ViatomError5("format");
  const sampleBytes = raw.slice(1, 51), digit = sampleBytes[0] >>> 7, sourceWords = new Uint16Array(25), counts = new Uint16Array(25), centeredCounts = new Int16Array(25), values = new Float32Array(25), multiplier = Math.fround(digit === 0 ? 0.03508772 : 2538071e-9);
  for (let i = 0; i < 25; i++) {
    const word = sampleBytes[i * 2] << 8 | sampleBytes[i * 2 + 1];
    sourceWords[i] = word;
    counts[i] = digit === 0 ? word & 255 : word & 4095;
    centeredCounts[i] = counts[i] - (digit === 0 ? 128 : 2048);
    values[i] = Math.fround(centeredCounts[i] * multiplier);
  }
  return {
    kind: "ecg",
    raw,
    sequenceRaw: raw[0],
    preparingReport: raw[0] === 0,
    digit,
    sampleBytes,
    sourceWords,
    counts,
    centeredCounts,
    values,
    unit: "mV",
    scaleBasis: "sdk-packet-digit",
    reservedRaw: raw[51],
    statusRaw: raw[52],
    probeOff: !!(raw[52] & 128),
    extensions: raw.slice(53),
    documentedNominalRateHz: 150,
    cadenceVerified: false
  };
}
function decodeViatomPc300Data(frame) {
  if (!frame || frame.family !== "pc300") throw new ViatomError5("input");
  const cmd = viatomBound(frame.command, 0, 255), selector = viatomBound(frame.parameterRaw, 0, 255), raw = viatomBytes(frame.payload, 0, 253), min = (n) => {
    if (raw.length < n) throw new ViatomError5("format");
  };
  if (cmd === 255 && selector === 1) {
    const sdkText = viatomSdkSignedByteText(raw);
    return {
      kind: "identity",
      raw,
      sdkText,
      deviceName: sdkText.replace(/^[\u0000-\u0020]+|[\u0000-\u0020]+$/g, "")
    };
  }
  if (cmd === 255 && selector === 16) {
    min(1);
    return { kind: "native-id", raw, ...fold(raw) };
  }
  if (cmd === 255 && (selector === 2 || selector === 4))
    return decodeViatomPc300Info(raw);
  if ((cmd === 49 || cmd === 81) && selector === 1)
    return {
      ...decodeViatomPc300Info(raw),
      kind: "module-info",
      module: cmd === 49 ? "ecg" : "oxygen"
    };
  if (cmd === 49 && selector === 2) {
    min(1);
    return {
      kind: "ecg-status",
      raw,
      flagsRaw: raw[0],
      digit: raw[0] >>> 7,
      probeOff: !!(raw[0] & 64),
      extensions: raw.slice(1)
    };
  }
  if (cmd === 81 && selector === 2) {
    min(1);
    return {
      kind: "oxygen-status",
      raw,
      flagsRaw: raw[0],
      bit5Raw: !!(raw[0] & 32),
      bit3Raw: !!(raw[0] & 8),
      bit6Raw: !!(raw[0] & 64),
      sdkBit6ShiftEqualsOne: (raw[0] & 64) >>> 2 === 1,
      extensions: raw.slice(1)
    };
  }
  if (cmd === 50) return decodeViatomPc300Ecg(raw);
  if (cmd === 51) {
    min(3);
    return {
      kind: "ecg-result",
      raw,
      analysisCodeRaw: raw[0],
      poorSignalReport: raw[0] === 255,
      outsideDocumentedCodeRange: raw[0] > 15 && raw[0] !== 255,
      reservedRaw: raw[1],
      heartRate: raw[2],
      extensions: raw.slice(3)
    };
  }
  if (cmd === 83) {
    min(5);
    const pulse = raw[1] | raw[2] << 8;
    return {
      kind: "oxygen",
      raw,
      spo2: raw[0],
      spo2Invalid: raw[0] === 0,
      spo2OutsideDocumentedRange: raw[0] > 100,
      pulseRate: pulse,
      pulseInvalid: pulse === 0,
      pulseOutsideDocumentedRange: pulse > 511,
      perfusionIndexRaw: raw[3],
      perfusionIndexPercent: raw[3] / 10,
      sdkPerfusionIndexPercent: Math.fround(raw[3] / 10),
      flagsRaw: raw[4],
      probeOff: !!(raw[4] & 2),
      pulseSearching: !!(raw[4] & 4),
      extensions: raw.slice(5),
      documentedNominalRateHz: 1
    };
  }
  if (cmd === 82 && selector === 1) {
    const w = projectViatomByteWave(raw);
    return {
      kind: "ppg",
      raw,
      sourceSamples: w.sourceSamples,
      samples: w.samples,
      highBits: w.highBits,
      sdkInvertedSamples: w.samples.map((n) => 127 - n),
      unit: "native-count",
      documentedNominalRateHz: 50,
      cadenceVerified: false
    };
  }
  if (cmd === 67 && selector === 1) return projectViatomPackedBp(raw);
  if (cmd === 67 && selector === 2) {
    min(1);
    const code = raw[0] & 127;
    return {
      kind: "blood-pressure-error",
      raw,
      flagsRaw: raw[0],
      errorTypeRaw: raw[0] >>> 7,
      codeRaw: code,
      interpretation: {
        1: "inflate-timeout",
        2: "overpressure",
        3: "pulse-not-detected",
        4: "motion",
        5: "measurement-failed",
        6: "leak",
        14: "low-battery",
        15: "low-battery"
      }[code] ?? null,
      extensions: raw.slice(1)
    };
  }
  if (cmd === 66) {
    min(2);
    return {
      kind: "blood-pressure-progress",
      raw,
      pressureRaw: (raw[0] & 15) << 8 | raw[1],
      pulseSignal: !!(raw[0] & 16),
      unitCodeRaw: raw[0] >>> 6,
      pressureUnit: "unestablished",
      flagsRaw: raw[0],
      extensions: raw.slice(2)
    };
  }
  if (cmd === 226 && selector === 1 || cmd === 115) {
    min(3);
    const word = raw[1] << 8 | raw[2], unit = raw[0] & 1, result = raw[0] >>> 4 & 3, digits = [raw[1] >>> 4, raw[1] & 15, raw[2] >>> 4, raw[2] & 15], valid = unit === 1 || digits.every((n) => n < 10), value = unit === 1 ? word : valid ? (digits[0] * 1e3 + digits[1] * 100 + digits[2] * 10 + digits[3]) / 10 : null;
    return {
      kind: "glucose",
      raw,
      flagsRaw: raw[0],
      unitRaw: unit,
      unit: unit ? "mg/dL" : "mmol/L",
      wordRaw: word,
      encoding: unit ? "unsigned-be16" : "packed-decimal-tenths",
      value,
      sdkValue: value === null ? null : Math.fround(value),
      validEncoding: valid,
      resultRaw: result,
      result: ["normal", "low", "high"][result] ?? null,
      extensions: raw.slice(3)
    };
  }
  if (cmd === 226 && (selector === 2 || selector === 3)) {
    min(3);
    const word = raw[1] << 8 | raw[2];
    return {
      kind: "analyte",
      analyte: selector === 2 ? "uric-acid" : "cholesterol",
      raw,
      flagsRaw: raw[0],
      wordRaw: word,
      sdkValue: selector === 2 ? Math.fround(word / 10) : word,
      unit: "unestablished",
      extensions: raw.slice(3)
    };
  }
  if (cmd === 114 && selector === 1) {
    min(3);
    const offset = raw[1] << 8 | raw[2];
    return {
      kind: "temperature",
      raw,
      flagsRaw: raw[0],
      resultRaw: raw[0] >>> 5 & 3,
      bit4Raw: !!(raw[0] & 16),
      offsetRaw: offset,
      valueCelsius: 30 + offset / 100,
      sdkValueCelsius: Math.fround(30 + Math.fround(offset / 100)),
      unit: "\xB0C",
      scaleBasis: "sdk-30-plus-offset-over100",
      extensions: raw.slice(3)
    };
  }
  if (cmd === 64 && selector === 3) {
    min(1);
    const w = fold(raw);
    return {
      kind: "bp-mode",
      raw,
      ...w,
      mode: ["adult", "newborn", "child"][w.valueRaw] ?? null
    };
  }
  if (cmd === 114 && selector === 3) {
    min(1);
    const w = fold(raw), site = {
      17: "ear",
      18: "ear",
      33: "adult-forehead",
      34: "adult-forehead",
      49: "child-forehead",
      50: "child-forehead",
      65: "object",
      66: "object"
    }[w.valueRaw];
    return {
      kind: "temperature-mode",
      raw,
      ...w,
      mode: site ?? null,
      unit: site ? (w.valueRaw & 15) === 1 ? "\xB0C" : "\xB0F" : null
    };
  }
  if (cmd === 228) {
    min(1);
    return {
      kind: "glucometer-type",
      raw,
      valueRaw: raw[0],
      extensions: raw.slice(1)
    };
  }
  if (cmd === 254 && selector === 2) {
    min(1);
    return {
      kind: "config",
      raw,
      flagsRaw: raw[0],
      bit0Raw: raw[0] & 1,
      extensions: raw.slice(1)
    };
  }
  const control = cmd === 48 && [1, 2, 5].includes(selector) ? selector === 5 ? "ecg-digit" : "ecg" : cmd === 64 && [1, 2].includes(selector) ? "blood-pressure" : cmd === 114 && selector === 2 ? "temperature-mode" : cmd === 227 ? "glucometer-type" : cmd === 82 && selector === 2 ? "oxygen-wave" : cmd === 112 ? "temperature-module" : cmd === 224 ? "glucose-module" : cmd === 254 && selector === 1 ? "config" : cmd === 255 && selector === 3 ? "clock" : null;
  if (control)
    return { kind: "control-report", raw, control, selectorRaw: selector };
  return { kind: "opaque", command: cmd, parameterRaw: selector, raw };
}

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/viatom/pc300/native.ts
import { ViatomError as ViatomError8 } from "../viatom-types.js";

// src/integrations/viatom/command-session.ts
import {
  openCommandGatt
} from "../command-gatt.js";
import { ViatomError as ViatomError7, viatomGatt } from "../viatom-types.js";
import { viatomLinkOwners as owners } from "../viatom-ownership.js";

// src/integrations/viatom/bounded-queue.ts
import { ViatomError as ViatomError6 } from "../viatom-types.js";
function createViatomQueue(capacity) {
  const slots = new Array(viatomBound(capacity, 1, 65536));
  let head = 0, size = 0;
  return {
    get size() {
      return size;
    },
    push(value) {
      if (size === capacity) throw new ViatomError6("capacity");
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
    throw new ViatomError7("input");
  const timeout = viatomBound(o.timeoutMs ?? 5e3, 1, 3e5), closeTimeout = viatomBound(o.closeTimeoutMs ?? 2e3, 1, 3e4), pause = viatomBound(o.writePauseMs ?? 0, 0, 1e3), decoder = o.decoder, life = new AbortController(), pending = /* @__PURE__ */ new Set(), transformCapacity = viatomBound(o.maxPendingFrames ?? 32, 1, 4096), transformBudget = viatomBound(o.maxPendingBytes ?? 1048576, 1, 67108864), transforms = o.transformFrame ? createViatomQueue(transformCapacity) : void 0, sensitive = new Set(o.sensitiveCommands ?? []);
  if (o.transformFrame !== void 0 && (typeof o.transformFrame !== "function" || typeof o.frameBytes !== "function") || o.dispose !== void 0 && typeof o.dispose !== "function" || [...sensitive].some((n) => !Number.isInteger(n) || n < 0 || n > 255))
    throw new ViatomError7("input");
  let transforming = false, inFlightBytes = 0, pendingTransformFrames = 0, pendingTransformBytes = 0;
  if (o.signal?.aborted) throw new ViatomError7("aborted");
  let sequence = viatomBound(o.initialSequence ?? 0, 0, 254), link, owned = false, closed = false, busy = false, frames = 0, failure, closing, request;
  const normalize = (e) => e instanceof ViatomError7 ? e : new ViatomError7("transport");
  const check = () => {
    if (closed)
      throw failure ?? new ViatomError7(o.signal?.aborted ? "aborted" : "closed");
  };
  const track = (p) => {
    pending.add(p);
    void p.finally(() => pending.delete(p)).catch(() => {
    });
    return p;
  };
  const fail = (e) => {
    failure ??= e ? normalize(e) : new ViatomError7("transport");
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
            failure ??= new ViatomError7("deadline");
            reject(failure);
            void close();
          }, ms);
        }),
        new Promise((_, reject) => {
          cancelled = () => reject(
            failure ?? new ViatomError7(o.signal?.aborted ? "aborted" : "closed")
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
      if (!o.matches(stamped, r.sequence)) throw new ViatomError7("ownership");
      o.validate(stamped);
      request = void 0;
      r.resolve(stamped);
    } else if (!o.onUnsolicited?.(stamped)) throw new ViatomError7("ownership");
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
      if (!Number.isSafeInteger(receivedTimeMs)) throw new ViatomError7("input");
      parsed = decoder.push(bytes, channel);
      for (const frame of parsed) {
        frames++;
        const stamped = { ...frame, receivedTimeMs };
        if (transforms) {
          const charge = o.frameBytes(stamped);
          if (!Number.isSafeInteger(charge) || charge < 1)
            throw new ViatomError7("input");
          if (pendingTransformFrames >= transformCapacity || charge > transformBudget - pendingTransformBytes)
            throw new ViatomError7("capacity");
          transforms.push({ frame: stamped, bytes: charge });
          pendingTransformFrames++;
          pendingTransformBytes += charge;
        } else deliver(stamped);
      }
      if (transforms) void drainTransforms();
      if ((o.rejectPartialWithoutRequest ?? true) && !request && decoder.bufferedBytes)
        throw new ViatomError7("ownership");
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
          reject(failure ?? new ViatomError7("closed"));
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
    if (request) throw new ViatomError7("busy");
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
    if (request) throw new ViatomError7("busy");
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
          Error: ViatomError7
        },
        life.signal,
        fail
      ));
      if (closed) {
        if (candidate && typeof candidate.close === "function" && !owners.has(candidate))
          await candidate.close();
        throw new ViatomError7("closed");
      }
      return candidate;
    });
    if (!link || typeof link !== "object" || typeof link.close !== "function")
      throw new ViatomError7("input");
    if (owners.has(link)) throw new ViatomError7("ownership");
    owners.add(link);
    owned = true;
    if (typeof link.subscribe !== "function" || typeof link.write !== "function" || typeof link.closed !== "boolean")
      throw new ViatomError7("input");
    if (link.closed) throw new ViatomError7("ownership");
    if (link.id !== o.expectedDeviceId) throw new ViatomError7("ownership");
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
      failure ?? new ViatomError7(o.signal?.aborted ? "aborted" : "closed")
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
    if (busy) throw new ViatomError7("busy");
    busy = true;
    const cancelled = () => fail(new ViatomError7("aborted"));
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

// src/integrations/viatom/pc-oximetry/gatt.ts
var pcOximetryNusGatt = Object.freeze({
  service: "6e400001-b5a3-f393-e0a9-e50e24dcca9e",
  command: "6e400002-b5a3-f393-e0a9-e50e24dcca9e",
  response: "6e400003-b5a3-f393-e0a9-e50e24dcca9e",
  maxWriteBytes: 20,
  maxNotifyBytes: 65536
});
var pcOximetryFffGatt = Object.freeze({
  service: "0000fff0-0000-1000-8000-00805f9b34fb",
  command: "0000fff2-0000-1000-8000-00805f9b34fb",
  response: "0000fff1-0000-1000-8000-00805f9b34fb",
  maxWriteBytes: 20,
  maxNotifyBytes: 65536
});
var viatomFfeGatt = Object.freeze({
  service: "0000ffe0-0000-1000-8000-00805f9b34fb",
  command: "0000fff2-0000-1000-8000-00805f9b34fb",
  response: "0000ffe4-0000-1000-8000-00805f9b34fb",
  maxWriteBytes: 20,
  maxNotifyBytes: 65536
});

// src/integrations/viatom/pc300/profiles.ts
var viatomPc300Profiles = Object.freeze({
  PC_300SNT: Object.freeze({ sdkModelId: 55, gatt: pcOximetryFffGatt }),
  "PC_300SNT-BLE": Object.freeze({ sdkModelId: 94, gatt: pcOximetryFffGatt }),
  "PC-200-BLE": Object.freeze({ sdkModelId: 104, gatt: pcOximetryFffGatt }),
  GM_300SNT: Object.freeze({ sdkModelId: 111, gatt: pcOximetryFffGatt }),
  CMI_PC303: Object.freeze({ sdkModelId: 122, gatt: pcOximetryFffGatt }),
  "GM_300SNT-BLE": Object.freeze({ sdkModelId: 128, gatt: pcOximetryFffGatt }),
  "PC-200": Object.freeze({ sdkModelId: 186, gatt: pcOximetryFffGatt }),
  "QC-200": Object.freeze({ sdkModelId: 187, gatt: pcOximetryFffGatt }),
  "DUAL-SPP": Object.freeze({ sdkModelId: 191, gatt: pcOximetryFffGatt })
});

// src/integrations/viatom/pc300/native.ts
function snapshotPc300(input) {
  if (!input || input.profile !== "pc300-sdk139" || !Object.hasOwn(viatomPc300Profiles, input.model) || !["ff02", "ff04"].includes(input.infoEdition) || typeof input.expectedDeviceId !== "string" || !input.expectedDeviceId || input.expectedDeviceId.length > 256 || [input.device, input.openLink].filter(Boolean).length !== 1 || input.openLink !== void 0 && typeof input.openLink !== "function")
    throw new ViatomError8("input");
  const expectedIdentityPayload = viatomBytes(
    input.expectedIdentityPayload,
    0,
    253
  ), expectedNativeIdPayload = viatomBytes(
    input.expectedNativeIdPayload,
    1,
    253
  ), expectedInfoPayload = viatomBytes(input.expectedInfoPayload, 2, 253);
  decodeViatomPc300Info(expectedInfoPayload);
  viatomBound(input.timeoutMs ?? 5e3, 1, 3e5);
  viatomBound(input.closeTimeoutMs ?? 2e3, 1, 3e4);
  viatomBound(input.writePauseMs ?? 0, 0, 1e3);
  viatomBound(input.maxBufferedFrames ?? 128, 1, 4096);
  viatomBound(input.maxBufferedBytes ?? 1048576, 1, 67108864);
  return {
    ...input,
    source: createSource({ ...input.source, deviceId: input.expectedDeviceId }),
    expectedIdentityPayload,
    expectedNativeIdPayload,
    expectedInfoPayload
  };
}
function createViatomPc300(input) {
  const o = snapshotPc300(input), decoder = createViatomPc300Decoder(), capacity = o.maxBufferedFrames ?? 128, budget = o.maxBufferedBytes ?? 1048576, queue = createViatomQueue(
    capacity
  ), operations = Object.keys(pc300RequestTable), setup = [
    "identity",
    "native-id",
    `info-${o.infoEdition}`
  ];
  let identity, nativeId, info, selector, received = 0, delivered = 0, discarded = 0, queuedBytes = 0, ecgSamples = 0, ppgSamples = 0, closing;
  const responses = [];
  const clear = () => {
    discarded += queue.clear();
    queuedBytes = 0;
  };
  const pin = (f) => {
    const d = decodeViatomPc300Data(f), expected = d.kind === "identity" ? o.expectedIdentityPayload : d.kind === "native-id" ? o.expectedNativeIdPayload : d.kind === "info" ? o.expectedInfoPayload : null;
    if (!expected || expected.length !== f.payload.length || f.payload.some((b, i) => b !== expected[i]))
      throw new ViatomError8("ownership");
    if (d.kind === "identity") {
      identity = d;
      responses[0] = f;
    } else if (d.kind === "native-id") {
      nativeId = d;
      responses[1] = f;
    } else if (d.kind === "info") {
      info = d;
      responses[2] = f;
    }
  };
  const query = async (exchange, op, value) => {
    const [command, parameter] = pc300RequestTable[op];
    selector = parameter;
    try {
      return await exchange(
        command,
        value === void 0 ? Uint8Array.of(operations.indexOf(op)) : Uint8Array.of(operations.indexOf(op), value)
      );
    } finally {
      selector = void 0;
    }
  };
  const session = createViatomCommandSession({
    ...o,
    protocol: viatomPc300Profiles[o.model].gatt,
    decoder,
    rejectPartialWithoutRequest: false,
    matches: (f) => f.parameterRaw === selector,
    encode: (command, _seq, body) => {
      const op = operations[body[0]];
      if (!op || pc300RequestTable[op][0] !== command)
        throw new ViatomError8("input");
      return encodeViatomPc300Request(
        op,
        body.length > 1 ? body[1] : void 0
      );
    },
    validate: (f) => {
      const d = decodeViatomPc300Data(f);
      if (d.kind === "identity" || d.kind === "native-id" || d.kind === "info")
        pin(f);
    },
    onUnsolicited: (f) => {
      if (f.command === 255 || f.command === 64 && f.parameterRaw === 3 || f.command === 114 && f.parameterRaw === 3 || f.command === 228)
        return false;
      const d = decodeViatomPc300Data(f), extra = d.kind === "ecg" ? d.sampleBytes.length + d.sourceWords.byteLength + d.counts.byteLength + d.centeredCounts.byteLength + d.values.byteLength + d.extensions.length : d.kind === "ppg" ? 4 * d.samples.length : "softwareBytes" in d ? d.softwareBytes.length + d.extensions.length : "extensions" in d ? d.extensions.length : 0, charge = f.raw.length + f.payload.length + d.raw.length + extra;
      if (queue.size >= capacity || charge > budget - queuedBytes)
        throw new ViatomError8("capacity");
      queue.push({
        charge,
        reading: {
          kind: "pc300-data",
          source: o.source,
          index: received,
          data: d,
          frame: f,
          clock: { kind: "utc-ms", timeMs: f.receivedTimeMs },
          clockBasis: "host-receipt",
          ...d.kind === "ecg" ? { ecgStartIndex: ecgSamples } : {},
          ...d.kind === "ppg" ? { ppgStartIndex: ppgSamples } : {}
        }
      });
      received++;
      queuedBytes += charge;
      if (d.kind === "ecg") ecgSamples += d.values.length;
      if (d.kind === "ppg") ppgSamples += d.samples.length;
      return true;
    },
    initialize: async (exchange) => {
      for (const op of setup) await query(exchange, op);
    }
  });
  session.signal.addEventListener("abort", clear, { once: true });
  const metadata = () => {
    if (!identity || !nativeId || !info) throw new ViatomError8("closed");
    return {
      profile: o.profile,
      model: o.model,
      sdkModelId: viatomPc300Profiles[o.model].sdkModelId,
      infoEdition: o.infoEdition,
      deviceId: o.expectedDeviceId,
      nativeIdentity: structuredClone(identity),
      nativeId: structuredClone(nativeId),
      info: structuredClone(info),
      responses: structuredClone(responses),
      identity: "selected-link-three-native-pins",
      automaticClockSync: false,
      automaticPolling: false,
      automaticMeasurementStart: false,
      continuity: "not-established"
    };
  };
  async function typed(op, kind, value) {
    const f = await query(session.exchange, op, value), d = decodeViatomPc300Data(f);
    if (d.kind !== kind) throw new ViatomError8("device", f.parameterRaw);
    return { data: d, frame: f };
  }
  return Object.freeze({
    ready: session.ready,
    get closed() {
      return session.closed;
    },
    metadata,
    getInfo: () => session.operation(async () => {
      for (const op of setup) await query(session.exchange, op);
      return metadata();
    }),
    getBpMode: () => session.operation(() => typed("bp-mode-read", "bp-mode")),
    setBpMode(mode) {
      if (![0, 1, 2].includes(mode))
        return Promise.reject(new ViatomError8("input"));
      return session.operation(() => typed("bp-mode-write", "bp-mode", mode));
    },
    getTempMode: () => session.operation(() => typed("temp-mode-read", "temperature-mode")),
    setTempMode(mode) {
      if (![17, 18, 33, 34, 49, 50, 65, 66].includes(mode))
        return Promise.reject(new ViatomError8("input"));
      return session.operation(
        () => typed("temp-mode-write", "control-report", mode)
      );
    },
    getGlucometerType: () => session.operation(() => typed("glucometer-type", "glucometer-type")),
    getEcgStatus: () => session.operation(() => typed("ecg-status", "ecg-status")),
    startEcg: () => session.operation(() => typed("ecg-start", "control-report")),
    stopEcg: () => session.operation(() => typed("ecg-stop", "control-report")),
    startBloodPressure: () => session.operation(() => typed("bp-start", "control-report")),
    stopBloodPressure: () => session.operation(() => typed("bp-stop", "control-report")),
    setEcgDigit(digit) {
      if (digit !== 0 && digit !== 1)
        return Promise.reject(new ViatomError8("input"));
      return session.operation(
        () => typed("ecg-digit", "control-report", digit)
      );
    },
    async read() {
      await session.ready;
      session.check();
      const s = queue.shift();
      if (!s) return null;
      queuedBytes -= s.charge;
      delivered++;
      return s.reading;
    },
    stats: () => ({
      ...session.stats(),
      queuedFrames: queue.size,
      queuedBytes,
      discardedFrames: discarded,
      receivedLiveFrames: received,
      deliveredLiveFrames: delivered,
      pendingBytes: decoder.bufferedBytes,
      retainedEcgSamples: ecgSamples,
      retainedPpgSamples: ppgSamples
    }),
    close() {
      if (closing) return closing;
      const partialBytes = decoder.bufferedBytes;
      clear();
      return closing = session.close().then((r) => ({
        ...r,
        partialBytes,
        discardedFrames: discarded,
        nativeAcquisitionStopped: false
      }));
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

// src/integrations/viatom/pc300/device.ts
import { ViatomError as ViatomError9 } from "../viatom-types.js";
function viatomPc300Device(mapping, input) {
  if (!mapping || !Object.keys(mapping).length || Object.entries(mapping).some(
    ([k, v]) => ![
      "ecg",
      "glucose",
      "temperature",
      "bloodPressure",
      "oxygenSaturation",
      "heartRate",
      "ppg",
      "events",
      "profile"
    ].includes(k) || v !== true
  ))
    throw new ViatomError9("input");
  const o = snapshotPc300(input), routes = Object.fromEntries(
    Object.keys(mapping).map((key) => [
      key,
      {
        read: async (c) => key === "profile" ? {
          kind: "pc300-profile",
          source: o.source,
          profile: c.metadata()
        } : c.read(),
        select: (r) => {
          if (r.kind === "pc300-profile") return r.profile;
          const d = r.data;
          if (key === "ecg")
            return d.kind === "ecg" ? {
              ...d,
              startIndex: r.ecgStartIndex,
              clockBasis: "host-retained-sample-index",
              continuity: "not-established"
            } : void 0;
          if (key === "glucose") return d.kind === "glucose" ? d : void 0;
          if (key === "temperature")
            return d.kind === "temperature" ? d : void 0;
          if (key === "bloodPressure")
            return d.kind === "blood-pressure" || d.kind === "blood-pressure-error" || d.kind === "blood-pressure-progress" ? d : void 0;
          if (key === "oxygenSaturation")
            return d.kind === "oxygen" ? {
              values: Uint8Array.of(d.spo2),
              invalid: Uint8Array.of(+d.spo2Invalid),
              outsideDocumentedRange: Uint8Array.of(
                +d.spo2OutsideDocumentedRange
              ),
              unit: "%",
              parameters: d,
              clockBasis: "host-receipt"
            } : void 0;
          if (key === "heartRate" && d.kind === "ecg-result")
            return {
              values: Uint16Array.of(d.heartRate),
              unit: "bpm",
              origin: "ecg",
              native: d,
              clockBasis: "host-receipt",
              documentedNominalRateHz: null
            };
          if (key === "heartRate")
            return d.kind === "oxygen" || d.kind === "blood-pressure" ? {
              values: Uint16Array.of(d.pulseRate),
              unit: "bpm",
              origin: d.kind === "oxygen" ? "oxygen" : "blood-pressure",
              native: d,
              clockBasis: "host-receipt",
              documentedNominalRateHz: d.kind === "oxygen" ? 1 : null
            } : void 0;
          if (key === "ppg")
            return d.kind === "ppg" ? {
              ...d,
              startIndex: r.ppgStartIndex,
              clockBasis: "host-retained-sample-index",
              continuity: "not-established"
            } : void 0;
          if (key === "events")
            return {
              data: {
                events: [
                  {
                    clock: r.clock,
                    code: {
                      system: "viatom/pc300-message",
                      value: r.frame.command
                    },
                    channel: d.kind
                  }
                ]
              },
              raw: [r]
            };
        }
      }
    ])
  );
  return pullDevice({
    id: "viatom:pc300",
    transport: o.source.transport,
    routes,
    maxSkippedReadings: 4096,
    connect: (_input, signal) => createViatomPc300({ ...o, signal })
  });
}
export {
  ViatomError10 as ViatomError,
  createViatomPc300,
  createViatomPc300Decoder,
  decodeViatomPc300Data,
  decodeViatomPc300Ecg,
  decodeViatomPc300Info,
  encodeViatomPc300Request,
  viatomPc300Device,
  viatomPc300Profiles
};
