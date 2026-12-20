import { ViatomError } from "../types.js";
import { viatomBound, viatomBytes } from "../codec.js";
import {
  createPcOximetryDecoder,
  encodePcOximetryFrame,
  decodePcOximetryHexInfo,
  decodePcOximetryData,
} from "../pc-oximetry/codec.js";
import type {
  ViatomSp20Frame,
  ViatomSp20Data,
  ViatomSp20Info,
} from "./types.js";
export type ViatomSp20Request =
  "info" | "serial" | "battery" | "config" | "parameters" | "wave";
/** Canonical strict AA55/type/u8-length/message/body/reflectedCRC8 framing. */
export const createViatomSp20Decoder = () => createPcOximetryDecoder("sp20");
/** Selected read-only queries and explicit feeds. No clock/config/factory/measurement/auth writer or invented heartbeat. */
export function encodeViatomSp20Request(
  operation: ViatomSp20Request,
  value?: number | boolean,
): Uint8Array {
  const table = {
    info: [240, 129],
    serial: [240, 130],
    battery: [240, 131],
    config: [15, 145],
    parameters: [15, 132],
    wave: [15, 133],
  } as const;
  if (!Object.hasOwn(table, operation)) throw new ViatomError("input");
  let body = new Uint8Array();
  if (operation === "parameters" || operation === "wave") {
    if (typeof value !== "boolean") throw new ViatomError("input");
    body = Uint8Array.of(value ? 1 : 0);
  } else if (operation === "config") {
    if (typeof value !== "number" || ![2, 3, 4].includes(value))
      throw new ViatomError("input");
    body = Uint8Array.of(value);
  } else if (value !== undefined) throw new ViatomError("input");
  const [type, message] = table[operation];
  return encodePcOximetryFrame(type, message, body);
}
/** Exact hexadecimal nibble INFO view;does not replace native name with a host Bluetooth name. */
export function decodeViatomSp20Info(input: Uint8Array): ViatomSp20Info {
  return decodePcOximetryHexInfo(input);
}
/** Complete selected SP20 query/live/config/temperature fields and unmodified raw/extensions. */
export function decodeViatomSp20Data(frame: ViatomSp20Frame): ViatomSp20Data {
  if (!frame || frame.family !== "sp20") throw new ViatomError("input");
  const type = viatomBound(frame.typeRaw, 0, 255),
    id = viatomBound(frame.messageRaw, 0, 255);
  if (frame.command !== ((type << 8) | id)) throw new ViatomError("input");
  const raw = viatomBytes(frame.payload, 0, 253),
    min = (n: number) => {
      if (raw.length < n) throw new ViatomError("format");
    };
  if (type === 240 && id === 1) return decodeViatomSp20Info(raw);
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
  if (type === 15 && id === 1) {
    const base = decodePcOximetryData(frame, "sp20");
    if (base.kind !== "parameters") throw new ViatomError("format");
    return {
      ...base,
      checkProbe: !!(raw[4] & 8),
      statusQuarterRaw: raw[4] >>> 6,
    };
  }
  if (type === 15 && id === 2) {
    const base = decodePcOximetryData(frame, "sp20");
    if (base.kind !== "wave") throw new ViatomError("format");
    return { ...base, sdkInvertedSamples: base.samples.map((n) => 127 - n) };
  }
  if (type === 15 && id === 17) {
    min(2);
    const range =
      raw[0] === 2
        ? ([85, 99] as const)
        : raw[0] === 3
          ? ([30, 99] as const)
          : raw[0] === 4
            ? ([100, 250] as const)
            : null;
    return {
      kind: "config",
      raw,
      typeRaw: raw[0],
      valueRaw: raw[1],
      setting:
        ({ 2: "spo2-low", 3: "pulse-low", 4: "pulse-high" } as const)[
          raw[0] as 2 | 3 | 4
        ] ?? null,
      documentedRange: range,
      outsideDocumentedRange: range
        ? raw[1] < range[0] || raw[1] > range[1]
        : null,
      extensions: raw.slice(2),
    };
  }
  if (type === 15 && (id === 4 || id === 5))
    return {
      kind: "stream-ack",
      stream: id === 4 ? "parameters" : "wave",
      raw,
    };
  if (type === 60 && id === 1) {
    min(3);
    const code = (raw[0] & 6) >>> 1,
      unit = (raw[0] & 1) as 0 | 1,
      word = (raw[1] << 8) | raw[2];
    return {
      kind: "temperature",
      raw,
      flagsRaw: raw[0],
      resultRaw: code,
      result: (["normal", "low", "high"] as const)[code] ?? null,
      unitRaw: unit,
      unit: unit === 0 ? "°C" : "°F",
      valueRaw: word,
      value: word / 100,
      extensions: raw.slice(3),
      clockBasis: "host-receipt",
    };
  }
  return { kind: "opaque", typeRaw: type, messageRaw: id, raw };
}
