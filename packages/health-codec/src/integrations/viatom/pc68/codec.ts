import { ViatomError } from "../types.js";
import { viatomBound, viatomBytes } from "../codec.js";
import {
  createPcOximetryDecoder,
  encodePcOximetryFrame,
  decodePcOximetryHexInfo,
  decodePcOximetryData,
} from "../pc-oximetry/codec.js";
import { validCheckmeCalendar } from "../checkme/calendar.js";
import type {
  ViatomPc68Frame,
  ViatomPc68Info,
  ViatomPc68Data,
  ViatomPc68Calendar,
} from "./types.js";
export type ViatomPc68Request =
  | "info"
  | "serial"
  | "parameters"
  | "wave"
  | "time"
  | "config"
  | "heartbeat"
  | "files";
const requests = {
  info: [240, 129],
  serial: [240, 130],
  parameters: [15, 132],
  wave: [15, 133],
  time: [15, 134],
  config: [15, 140],
  heartbeat: [15, 128],
  files: [15, 138],
} as const;
/** Read-only query/transfer and explicit stream/heartbeat vocabulary. No delete,clock/config write or generic register access. */
export function encodeViatomPc68Request(
  operation: ViatomPc68Request,
  value?: boolean | number,
) {
  if (!Object.hasOwn(requests, operation)) throw new ViatomError("input");
  let body = new Uint8Array();
  if (operation === "parameters" || operation === "wave") {
    if (typeof value !== "boolean") throw new ViatomError("input");
    body = Uint8Array.of(value ? 1 : 0);
  } else if (operation === "heartbeat")
    body = Uint8Array.of(
      viatomBound(value === undefined ? 5 : (value as number), 0, 255),
    );
  else if (operation === "files") {
    const index = viatomBound(value as number, 0, 65535);
    body = Uint8Array.of(index >>> 8, index & 255);
  } else {
    if (value !== undefined) throw new ViatomError("input");
    if (operation === "config") body = new Uint8Array(7);
  }
  const [type, message] = requests[operation];
  return encodePcOximetryFrame(type, message, body);
}
export function createViatomPc68Decoder() {
  return createPcOximetryDecoder("pc68");
}
/** Exact PC68 F0 INFO uses hexadecimal nibble text,unlike PC60's decimal nibble view. */
export function decodeViatomPc68Info(input: Uint8Array): ViatomPc68Info {
  return decodePcOximetryHexInfo(input);
}
/** PC68 native calendar uses a full BE16 year;no UTC/timezone conversion. */
export function decodeViatomPc68Calendar(
  input: Uint8Array,
): ViatomPc68Calendar {
  const raw = viatomBytes(input, 7, 253),
    v = {
      year: (raw[0] << 8) | raw[1],
      month: raw[2],
      day: raw[3],
      hour: raw[4],
      minute: raw[5],
      second: raw[6],
    };
  return {
    ...v,
    raw,
    valid: validCheckmeCalendar(v),
    clockBasis: "device-civil",
    yearEncoding: "uint16-be",
  };
}
export function decodeViatomPc68Data(frame: ViatomPc68Frame): ViatomPc68Data {
  if (!frame || frame.family !== "pc68") throw new ViatomError("input");
  const type = viatomBound(frame.typeRaw, 0, 255),
    id = viatomBound(frame.messageRaw, 0, 255);
  if (frame.command !== ((type << 8) | id)) throw new ViatomError("input");
  const raw = viatomBytes(frame.payload, 0, 253),
    min = (n: number) => {
      if (raw.length < n) throw new ViatomError("format");
    };
  if (type === 240 && id === 1) return decodeViatomPc68Info(raw);
  if (type === 240 && id === 2)
    return {
      kind: "serial",
      raw,
      printableAscii: raw.every((n) => n >= 32 && n <= 126)
        ? String.fromCharCode(...raw)
        : null,
    };
  if (type === 15) {
    if (id === 1) {
      const base = decodePcOximetryData(frame, "pc68");
      if (base.kind !== "parameters") throw new ViatomError("format");
      return {
        ...base,
        checkProbe: !!(raw[4] & 8),
        voltageCodeRaw: raw[5] & 31,
        voltageVolts: (raw[5] & 31) / 10,
        voltageEncoding: "low5-div10",
      };
    }
    if (id === 2) {
      const base = decodePcOximetryData(frame, "pc68");
      if (base.kind !== "wave") throw new ViatomError("format");
      return base;
    }
    if (id === 4 || id === 5)
      return {
        kind: "stream-ack",
        stream: id === 4 ? "parameters" : "wave",
        raw,
      };
    if (id === 6) {
      min(7);
      return { kind: "time", raw, calendar: decodeViatomPc68Calendar(raw) };
    }
    if (id === 12) {
      min(6);
      return {
        kind: "config",
        raw,
        alertCodeRaw: raw[0],
        alert: raw[0] === 1,
        spo2LowRaw: raw[1],
        pulseLowRaw: raw[2],
        pulseHighRaw: raw[3],
        pulseBeepCodeRaw: raw[4],
        pulseBeep: raw[4] === 1,
        sensorAlertCodeRaw: raw[5],
        sensorAlert: raw[5] === 1,
      };
    }
    if (id === 0) {
      min(4);
      return {
        kind: "heartbeat",
        raw,
        intervalRaw: raw[0],
        flagsRaw: raw[1],
        probeOff: !!(raw[1] & 2),
        pulseSearching: !!(raw[1] & 4),
        checkProbe: !!(raw[1] & 8),
        voltageFlagsRaw: raw[2],
        voltageCodeRaw: raw[2] & 31,
        voltageVolts: (raw[2] & 31) / 10,
        batteryQuarter: raw[2] >>> 6,
        waveEnabled: !!(raw[2] & 32),
        parameterFlagsRaw: raw[3],
        parametersEnabled: !!(raw[3] & 1),
      };
    }
    if (id === 10 || id === 11)
      return {
        kind: "transfer",
        stage: id === 10 ? "directory-or-metadata" : "content",
        raw,
      };
  }
  return { kind: "opaque", typeRaw: type, messageRaw: id, raw };
}
