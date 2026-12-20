import { viatomSdkSignedByteText } from "../sdk-text.js";
import { createViatomModuleDecoder } from "../pc-oximetry/module.js";
import { projectViatomPackedBp } from "../packed-bp.js";
import { ViatomError } from "../types.js";
import { viatomBytes, viatomBound } from "../codec.js";
import {
  encodePcOximetryFrame,
  pcOximetryHexVersion,
} from "../pc-oximetry/codec.js";
import { projectViatomByteWave } from "../five-byte-wave.js";
import type {
  ViatomPc100Frame,
  ViatomPc100Data,
  ViatomPc100Info,
} from "./types.js";
export type ViatomPc100Request =
  "identity" | "native-id" | "info" | "bp-unit" | "bp-start" | "bp-stop";
/** One canonical AA55/reflectedCRC8 framer;PC100 maps command/state fields to its native meaning. */
export const createViatomPc100Decoder = () =>
  createViatomModuleDecoder("pc100");
/** Finite SDK queries and explicit cuff controls;no calibration/unit/clock/factory writer or invented realtime poll. */
export function encodeViatomPc100Request(
  operation: ViatomPc100Request,
): Uint8Array {
  const table = {
    identity: [255, 1],
    "native-id": [255, 16],
    info: [81, 1],
    "bp-unit": [69, 2],
    "bp-start": [64, 1],
    "bp-stop": [64, 2],
  } as const;
  if (!Object.hasOwn(table, operation)) throw new ViatomError("input");
  const [command, parameter] = table[operation];
  return encodePcOximetryFrame(command, parameter);
}
const version = pcOximetryHexVersion;
/** Exactly three native INFO bytes;SDK routes every other51 body length to its finger-out notification branch. */
export function decodeViatomPc100Info(input: Uint8Array): ViatomPc100Info {
  const raw = viatomBytes(input, 0, 253);
  if (raw.length !== 3) throw new ViatomError("format");
  const level = raw[2] & 7,
    charging = (raw[2] >>> 4) & 3;
  return {
    kind: "info",
    raw,
    softwareByte: raw[0],
    hardwareByte: raw[1],
    softwareVersion: version(raw[0]),
    hardwareVersion: version(raw[1]),
    versionEncoding: "hex-nibble-text",
    flagsRaw: raw[2],
    batteryLevelRaw: level,
    batteryPercentRange: level < 4 ? [level * 25, (level + 1) * 25] : null,
    chargingRaw: charging,
    charging:
      (["not-charging", "charging", "complete"] as const)[charging] ?? null,
  };
}
/** Native public BP/oximetry plus reviewed auxiliary module counts/statuses;raw extensions always preserved. */
export function decodeViatomPc100Data(
  frame: ViatomPc100Frame,
): ViatomPc100Data {
  if (!frame || frame.family !== "pc100") throw new ViatomError("input");
  const cmd = viatomBound(frame.command, 0, 255),
    parameter = viatomBound(frame.parameterRaw, 0, 255),
    raw = viatomBytes(frame.payload, 0, 253),
    min = (n: number) => {
      if (raw.length < n) throw new ViatomError("format");
    };
  if (cmd === 255 && parameter === 1) {
    const sdkText = viatomSdkSignedByteText(raw);
    return {
      kind: "identity",
      raw,
      sdkText,
      serial: sdkText.replace(/^[\u0000-\u0020]+|[\u0000-\u0020]+$/g, ""),
    };
  }
  if (cmd === 255 && parameter === 16) {
    min(2);
    let value = 0;
    for (let i = 0; i < raw.length; i++) value |= raw[i] << ((i * 8) & 31);
    return {
      kind: "native-id",
      raw,
      sdkValueSigned: value,
      valueRaw: value >>> 0,
    };
  }
  if (cmd === 81)
    return raw.length === 3
      ? decodeViatomPc100Info(raw)
      : {
          kind: "finger-out-report",
          raw,
          interpretation: "sdk-non3byte-info-notification",
        };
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
      perfusionIndexInvalid: raw[3] === 0,
      flagsRaw: raw[4],
      detecting: !!(raw[4] & 2),
      scanning: !!(raw[4] & 4),
      extensions: raw.slice(5),
      documentedNominalRateHz: 1,
    };
  }
  if (cmd === 82) {
    const w = projectViatomByteWave(raw);
    return {
      kind: "wave",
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
  if (cmd === 67 && parameter === 1) return projectViatomPackedBp(raw);
  if (cmd === 67 && parameter === 2) {
    min(1);
    const code = raw[0] & 15;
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
            15: "low-battery",
          } as const
        )[code as 1 | 2 | 3 | 4 | 5 | 6 | 15] ?? null,
      extensions: raw.slice(1),
    };
  }
  if (cmd === 66) {
    min(2);
    return {
      kind: "blood-pressure-progress",
      raw,
      flagsRaw: raw[0],
      pulseSignal: ((raw[0] >>> 4) & 1) as 0 | 1,
      pressureRaw: ((raw[0] & 15) << 8) | raw[1],
      pressureUnit: "unestablished",
      extensions: raw.slice(2),
    };
  }
  if (cmd === 69 && parameter === 2) {
    min(1);
    return {
      kind: "bp-unit",
      raw,
      valueRaw: raw[0],
      unitMapping: "unestablished",
      extensions: raw.slice(1),
    };
  }
  const module = (
    {
      64: "blood-pressure",
      80: "oxygen",
      112: "temperature",
      224: "glucose",
    } as const
  )[cmd as 64 | 80 | 112 | 224];
  if (module)
    return {
      kind: "module-state",
      module,
      stateRaw: parameter,
      state:
        parameter === 1
          ? "start-report"
          : parameter === 2
            ? "end-report"
            : module === "blood-pressure" && parameter === 4
              ? "calibration-report"
              : null,
      raw,
    };
  const statusModule = (
    {
      65: "blood-pressure",
      84: "oxygen",
      113: "temperature",
      225: "glucose",
    } as const
  )[cmd as 65 | 84 | 113 | 225];
  if (statusModule) {
    const full = statusModule !== "blood-pressure";
    min(full ? 3 : 1);
    return {
      kind: "module-status",
      module: statusModule,
      raw,
      statusRaw: raw[0],
      softwareVersion: full ? version(raw[1]) : null,
      hardwareVersion: full ? version(raw[2]) : null,
      extensions: raw.slice(full ? 3 : 1),
    };
  }
  if (cmd === 226) {
    min(3);
    return {
      kind: "module-result",
      module: "glucose",
      raw,
      flagsRaw: raw[0],
      sdkTypeRaw: ((raw[0] & 128) >>> 4) as 0 | 8,
      unitCodeRaw: raw[0] & 15,
      valueRaw: raw[1] | (raw[2] << 8),
      units: "unestablished",
      extensions: raw.slice(3),
    };
  }
  if (cmd === 114) {
    min(3);
    return {
      kind: "module-result",
      module: "temperature",
      raw,
      flagsRaw: raw[0],
      statusRaw: (raw[0] & 96) >>> 5,
      wordRaw: (raw[1] << 8) | raw[2],
      valueRaw: ((raw[1] & 15) << 8) | raw[2],
      units: "unestablished",
      extensions: raw.slice(3),
    };
  }
  return { kind: "opaque", command: cmd, parameterRaw: parameter, raw };
}
