import { viatomSdkSignedByteText } from "../sdk-text.js";
import { ViatomError } from "../types.js";
import { viatomBound, viatomBytes } from "../codec.js";
import { createViatomModuleDecoder } from "../pc-oximetry/module.js";
import { encodePcOximetryFrame } from "../pc-oximetry/codec.js";
import { projectViatomByteWave } from "../five-byte-wave.js";
import { projectViatomPackedBp } from "../packed-bp.js";
import type {
  ViatomPc300Frame,
  ViatomPc300Data,
  ViatomPc300Info,
} from "./types.js";
export const createViatomPc300Decoder = () =>
  createViatomModuleDecoder("pc300");
export const pc300RequestTable = {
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
  "ecg-digit": [48, 5],
} as const;
export type ViatomPc300Request = keyof typeof pc300RequestTable;
/** Finite read/explicit control/settings vocabulary;no clock,deletion,shutdown,calibration or arbitrary command writer. */
export function encodeViatomPc300Request(
  operation: ViatomPc300Request,
  value?: number,
) {
  if (!Object.hasOwn(pc300RequestTable, operation))
    throw new ViatomError("input");
  let body = new Uint8Array();
  if (operation === "bp-mode-read") body = Uint8Array.of(16);
  else if (
    operation === "bp-mode-write" ||
    operation === "temp-mode-write" ||
    operation === "ecg-digit"
  ) {
    const allowed =
      operation === "bp-mode-write"
        ? [0, 1, 2]
        : operation === "temp-mode-write"
          ? [17, 18, 33, 34, 49, 50, 65, 66]
          : [0, 1];
    if (typeof value !== "number" || !allowed.includes(value))
      throw new ViatomError("input");
    body = Uint8Array.of(value);
  } else if (value !== undefined) throw new ViatomError("input");
  if (operation === "bp-mode-read" && value !== undefined)
    throw new ViatomError("input");
  const [command, selector] = pc300RequestTable[operation];
  return encodePcOximetryFrame(command, selector, body);
}
const version = (n: number) => `${n >>> 4}.${n & 15}`;
const fold = (raw: Uint8Array) => {
  let signed = 0;
  for (let i = 0; i < raw.length; i++) signed |= raw[i] << ((i * 8) & 31);
  return { valueRaw: signed >>> 0, sdkValueSigned: signed };
};
/** Exact SDK length-dependent INFO layouts. Missing battery fields stay absent rather than SDK zero defaults. */
export function decodeViatomPc300Info(input: Uint8Array): ViatomPc300Info {
  const raw = viatomBytes(input, 0, 253);
  if (raw.length < 2) throw new ViatomError("format");
  const hardware = raw.length === 4 ? 2 : 1,
    softwareBytes = raw.slice(0, hardware),
    batteryOffset = hardware + 1,
    flags = raw.length > batteryOffset ? raw[batteryOffset] : undefined,
    level = flags === undefined ? undefined : flags & 15;
  return {
    kind: "info",
    raw,
    softwareBytes,
    hardwareByte: raw[hardware],
    softwareVersion: Array.from(softwareBytes, version).join("."),
    hardwareVersion: version(raw[hardware]),
    versionEncoding: "decimal-nibble-text",
    ...(flags === undefined
      ? {}
      : { flagsRaw: flags, batteryLevelRaw: level, chargingRaw: flags >>> 4 }),
    batteryPercentRange:
      level !== undefined && level < 4 ? [level * 25, (level + 1) * 25] : null,
    extensions: raw.slice(
      flags === undefined ? hardware + 1 : batteryOffset + 1,
    ),
  };
}
/** SDK ECG packet projection:all raw25 BE words plus source8/12bit amplitudes,centered counts and float32 SDK mV view. */
export function decodeViatomPc300Ecg(input: Uint8Array) {
  const raw = viatomBytes(input, 0, 253);
  if (raw.length < 53) throw new ViatomError("format");
  const sampleBytes = raw.slice(1, 51),
    digit = (sampleBytes[0] >>> 7) as 0 | 1,
    sourceWords = new Uint16Array(25),
    counts = new Uint16Array(25),
    centeredCounts = new Int16Array(25),
    values = new Float32Array(25),
    multiplier = Math.fround(digit === 0 ? 0.03508772 : 0.002538071);
  for (let i = 0; i < 25; i++) {
    const word = (sampleBytes[i * 2] << 8) | sampleBytes[i * 2 + 1];
    sourceWords[i] = word;
    counts[i] = digit === 0 ? word & 255 : word & 4095;
    centeredCounts[i] = counts[i] - (digit === 0 ? 128 : 2048);
    values[i] = Math.fround(centeredCounts[i] * multiplier);
  }
  return {
    kind: "ecg" as const,
    raw,
    sequenceRaw: raw[0],
    preparingReport: raw[0] === 0,
    digit,
    sampleBytes,
    sourceWords,
    counts,
    centeredCounts,
    values,
    unit: "mV" as const,
    scaleBasis: "sdk-packet-digit" as const,
    reservedRaw: raw[51],
    statusRaw: raw[52],
    probeOff: !!(raw[52] & 128),
    extensions: raw.slice(53),
    documentedNominalRateHz: 150 as const,
    cadenceVerified: false as const,
  };
}
/** All selected PC300 sensor/native reports. Unknown messages/codes remain raw;invalid packed decimal is not fabricated zero. */
export function decodeViatomPc300Data(
  frame: ViatomPc300Frame,
): ViatomPc300Data {
  if (!frame || frame.family !== "pc300") throw new ViatomError("input");
  const cmd = viatomBound(frame.command, 0, 255),
    selector = viatomBound(frame.parameterRaw, 0, 255),
    raw = viatomBytes(frame.payload, 0, 253),
    min = (n: number) => {
      if (raw.length < n) throw new ViatomError("format");
    };
  if (cmd === 255 && selector === 1) {
    const sdkText = viatomSdkSignedByteText(raw);
    return {
      kind: "identity",
      raw,
      sdkText,
      deviceName: sdkText.replace(/^[\u0000-\u0020]+|[\u0000-\u0020]+$/g, ""),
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
      module: cmd === 49 ? "ecg" : "oxygen",
    };
  if (cmd === 49 && selector === 2) {
    min(1);
    return {
      kind: "ecg-status",
      raw,
      flagsRaw: raw[0],
      digit: (raw[0] >>> 7) as 0 | 1,
      probeOff: !!(raw[0] & 64),
      extensions: raw.slice(1),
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
      extensions: raw.slice(1),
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
      extensions: raw.slice(3),
    };
  }
  if (cmd === 83) {
    min(5);
    const pulse = raw[1] | (raw[2] << 8);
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
      documentedNominalRateHz: 1,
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
      cadenceVerified: false,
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
      errorTypeRaw: (raw[0] >>> 7) as 0 | 1,
      codeRaw: code,
      interpretation:
        (
          {
            1: "inflate-timeout",
            2: "overpressure",
            3: "pulse-not-detected",
            4: "motion",
            5: "measurement-failed",
            6: "leak",
            14: "low-battery",
            15: "low-battery",
          } as const
        )[code as 1 | 2 | 3 | 4 | 5 | 6 | 14 | 15] ?? null,
      extensions: raw.slice(1),
    };
  }
  if (cmd === 66) {
    min(2);
    return {
      kind: "blood-pressure-progress",
      raw,
      pressureRaw: ((raw[0] & 15) << 8) | raw[1],
      pulseSignal: !!(raw[0] & 16),
      unitCodeRaw: raw[0] >>> 6,
      pressureUnit: "unestablished",
      flagsRaw: raw[0],
      extensions: raw.slice(2),
    };
  }
  if ((cmd === 226 && selector === 1) || cmd === 115) {
    min(3);
    const word = (raw[1] << 8) | raw[2],
      unit = raw[0] & 1,
      result = (raw[0] >>> 4) & 3,
      digits = [raw[1] >>> 4, raw[1] & 15, raw[2] >>> 4, raw[2] & 15],
      valid = unit === 1 || digits.every((n) => n < 10),
      value =
        unit === 1
          ? word
          : valid
            ? (digits[0] * 1000 +
                digits[1] * 100 +
                digits[2] * 10 +
                digits[3]) /
              10
            : null;
    return {
      kind: "glucose",
      raw,
      flagsRaw: raw[0],
      unitRaw: unit as 0 | 1,
      unit: unit ? "mg/dL" : "mmol/L",
      wordRaw: word,
      encoding: unit ? "unsigned-be16" : "packed-decimal-tenths",
      value,
      sdkValue: value === null ? null : Math.fround(value),
      validEncoding: valid,
      resultRaw: result,
      result: (["normal", "low", "high"] as const)[result] ?? null,
      extensions: raw.slice(3),
    };
  }
  if (cmd === 226 && (selector === 2 || selector === 3)) {
    min(3);
    const word = (raw[1] << 8) | raw[2];
    return {
      kind: "analyte",
      analyte: selector === 2 ? "uric-acid" : "cholesterol",
      raw,
      flagsRaw: raw[0],
      wordRaw: word,
      sdkValue: selector === 2 ? Math.fround(word / 10) : word,
      unit: "unestablished",
      extensions: raw.slice(3),
    };
  }
  if (cmd === 114 && selector === 1) {
    min(3);
    const offset = (raw[1] << 8) | raw[2];
    return {
      kind: "temperature",
      raw,
      flagsRaw: raw[0],
      resultRaw: (raw[0] >>> 5) & 3,
      bit4Raw: !!(raw[0] & 16),
      offsetRaw: offset,
      valueCelsius: 30 + offset / 100,
      sdkValueCelsius: Math.fround(30 + Math.fround(offset / 100)),
      unit: "°C",
      scaleBasis: "sdk-30-plus-offset-over100",
      extensions: raw.slice(3),
    };
  }
  if (cmd === 64 && selector === 3) {
    min(1);
    const w = fold(raw);
    return {
      kind: "bp-mode",
      raw,
      ...w,
      mode: (["adult", "newborn", "child"] as const)[w.valueRaw] ?? null,
    };
  }
  if (cmd === 114 && selector === 3) {
    min(1);
    const w = fold(raw),
      site = (
        {
          17: "ear",
          18: "ear",
          33: "adult-forehead",
          34: "adult-forehead",
          49: "child-forehead",
          50: "child-forehead",
          65: "object",
          66: "object",
        } as const
      )[w.valueRaw as 17 | 18 | 33 | 34 | 49 | 50 | 65 | 66];
    return {
      kind: "temperature-mode",
      raw,
      ...w,
      mode: site ?? null,
      unit: site ? ((w.valueRaw & 15) === 1 ? "°C" : "°F") : null,
    };
  }
  if (cmd === 228) {
    min(1);
    return {
      kind: "glucometer-type",
      raw,
      valueRaw: raw[0],
      extensions: raw.slice(1),
    };
  }
  if (cmd === 254 && selector === 2) {
    min(1);
    return {
      kind: "config",
      raw,
      flagsRaw: raw[0],
      bit0Raw: (raw[0] & 1) as 0 | 1,
      extensions: raw.slice(1),
    };
  }
  const control =
    cmd === 48 && [1, 2, 5].includes(selector)
      ? selector === 5
        ? "ecg-digit"
        : "ecg"
      : cmd === 64 && [1, 2].includes(selector)
        ? "blood-pressure"
        : cmd === 114 && selector === 2
          ? "temperature-mode"
          : cmd === 227
            ? "glucometer-type"
            : cmd === 82 && selector === 2
              ? "oxygen-wave"
              : cmd === 112
                ? "temperature-module"
                : cmd === 224
                  ? "glucose-module"
                  : cmd === 254 && selector === 1
                    ? "config"
                    : cmd === 255 && selector === 3
                      ? "clock"
                      : null;
  if (control)
    return { kind: "control-report", raw, control, selectorRaw: selector };
  return { kind: "opaque", command: cmd, parameterRaw: selector, raw };
}
