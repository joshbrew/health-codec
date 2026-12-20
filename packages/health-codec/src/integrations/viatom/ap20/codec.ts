import { ViatomError } from "../types.js";
import { viatomBound, viatomBytes } from "../codec.js";
import {
  createPcOximetryDecoder,
  encodePcOximetryFrame,
  decodePcOximetryHexInfo,
  decodePcOximetryData,
} from "../pc-oximetry/codec.js";
import type {
  ViatomAp20Frame,
  ViatomAp20Data,
  ViatomAp20Info,
  ViatomAp20Stream,
} from "./types.js";
export type ViatomAp20Request =
  "info" | "serial" | "battery" | "config" | ViatomAp20Stream;
/** Canonical strict AA55 framing,259-byte scratch,CRC8 reflected8C/init0. */
export const createViatomAp20Decoder = () => createPcOximetryDecoder("ap20");
/** Read-only queries or explicit boolean feeds. Config0 follows SDK dispatch toF0/84;1..4 use0F/91. */
export function encodeViatomAp20Request(
  operation: ViatomAp20Request,
  value?: number | boolean,
): Uint8Array {
  const table = {
    info: [240, 129],
    serial: [240, 130],
    battery: [240, 131],
    config: [15, 145],
    oxygenParameters: [15, 132],
    oxygenWave: [15, 133],
    breathParameters: [45, 131],
    breathWave: [45, 132],
  } as const;
  if (!Object.hasOwn(table, operation)) throw new ViatomError("input");
  let body = new Uint8Array();
  if (operation.endsWith("Parameters") || operation.endsWith("Wave")) {
    if (typeof value !== "boolean") throw new ViatomError("input");
    body = Uint8Array.of(value ? 1 : 0);
  } else if (operation === "config") {
    if (typeof value !== "number" || ![0, 1, 2, 3, 4].includes(value))
      throw new ViatomError("input");
    if (value === 0) return encodePcOximetryFrame(240, 132);
    body = Uint8Array.of(value);
  } else if (value !== undefined) throw new ViatomError("input");
  const [type, message] = table[operation];
  return encodePcOximetryFrame(type, message, body);
}
/** Exact SDK nibble and signed-byte-to-char name views,beside original bytes. */
export function decodeViatomAp20Info(input: Uint8Array): ViatomAp20Info {
  return decodePcOximetryHexInfo(input);
}
/** All four sensor feeds,identity,battery,read-only configs and feed ACK bodies. Unknown pairs remain opaque. */
export function decodeViatomAp20Data(frame: ViatomAp20Frame): ViatomAp20Data {
  if (!frame || frame.family !== "ap20") throw new ViatomError("input");
  const type = viatomBound(frame.typeRaw, 0, 255),
    id = viatomBound(frame.messageRaw, 0, 255);
  if (frame.command !== ((type << 8) | id)) throw new ViatomError("input");
  const raw = viatomBytes(frame.payload, 0, 253),
    min = (n: number) => {
      if (raw.length < n) throw new ViatomError("format");
    };
  if (type === 240 && id === 1) return decodeViatomAp20Info(raw);
  if (type === 240 && id === 2)
    return {
      kind: "serial",
      raw,
      printableAscii: raw.every((n) => n >= 32 && n <= 126)
        ? String.fromCharCode(...raw)
        : null,
      sdkText: Array.from(raw, (n) =>
        String.fromCharCode(n < 128 ? n : n + 65280),
      ).join(""),
    };
  if (type === 240 && id === 3) {
    min(1);
    let value = 0;
    for (let i = 0; i < raw.length; i++) value |= raw[i] << ((i * 8) & 31);
    const unsigned = value >>> 0;
    return {
      kind: "battery",
      raw,
      sdkValueSigned: value,
      valueRaw: unsigned,
      percentRange: unsigned < 4 ? [unsigned * 25, (unsigned + 1) * 25] : null,
    };
  }
  if (type === 15 && (id === 1 || id === 2)) {
    const d = decodePcOximetryData(frame, "ap20");
    if (d.kind === "parameters") return d;
    if (d.kind === "wave")
      return { ...d, sdkInvertedSamples: d.samples.map((n) => 127 - n) };
    throw new ViatomError("format");
  }
  if (type === 45 && id === 2) {
    min(2);
    return {
      kind: "breath-parameters",
      raw,
      respirationRate: raw[0],
      respirationInvalid: raw[0] === 0,
      respirationOutsideDocumentedRange: raw[0] < 6 || raw[0] > 60,
      flagsRaw: raw[1],
      signRaw: (raw[1] & 1) as 0 | 1,
      noBreathing: !!(raw[1] & 1),
      extensions: raw.slice(2),
      unit: "breaths/min",
      documentedNominalRateHz: 1,
    };
  }
  if (type === 45 && id === 1) {
    min(4);
    const flowRaw = raw[0] | (raw[1] << 8),
      snoreRaw = raw[2] | (raw[3] << 8);
    return {
      kind: "breath-wave",
      raw,
      flowBytes: raw.slice(0, 2),
      snoreBytes: raw.slice(2, 4),
      flowRaw,
      snoreRaw,
      flowOutsideDocumentedRange: flowRaw > 4095,
      snoreOutsideDocumentedRange: snoreRaw > 4095,
      extensions: raw.slice(4),
      unit: "native-count",
      documentedNominalRateHz: 50,
      cadenceVerified: false,
    };
  }
  if ((type === 240 && id === 4) || (type === 15 && id === 17)) {
    const backlight = type === 240;
    min(backlight ? 1 : 2);
    const selector = backlight ? 0 : raw[0],
      value = raw[backlight ? 0 : 1];
    const settings = [
      "backlight",
      "alarm-switch",
      "spo2-low",
      "pulse-low",
      "pulse-high",
    ] as const;
    const ranges: readonly (readonly [number, number])[] = [
      [0, 5],
      [0, 1],
      [85, 99],
      [30, 99],
      [100, 250],
    ];
    const range = ranges[selector] ?? null;
    return {
      kind: "config",
      raw,
      typeRaw: selector,
      valueRaw: value,
      setting: settings[selector] ?? null,
      documentedRange: range,
      outsideDocumentedRange: range
        ? value < range[0] || value > range[1]
        : null,
      extensions: raw.slice(backlight ? 1 : 2),
    };
  }
  if (
    (type === 15 && (id === 4 || id === 5)) ||
    (type === 45 && (id === 3 || id === 4))
  )
    return {
      kind: "stream-ack",
      stream:
        type === 15
          ? id === 4
            ? "oxygenParameters"
            : "oxygenWave"
          : id === 3
            ? "breathWave"
            : "breathParameters",
      raw,
    };
  return { kind: "opaque", typeRaw: type, messageRaw: id, raw };
}
