import {
  EmotiBitError,
  emotiBitSignalTags,
  type EmotiBitHeader,
  type EmotiBitPacket,
  type EmotiBitSignalTag,
  type EmotiBitSignal,
  type EmotiBitBatch,
} from "./types.js";
import type { HealthEventBatch } from "../../api/types.js";
import { emotiBitChannelInfo, type EmotiBitInfoFile } from "./metadata.js";
const utf8 = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }),
  signalTags = new Set<string>([
    ...Object.values(emotiBitSignalTags).flat(),
    "BI",
    "H0",
    "BV",
    "B%",
    "SD",
  ]);
export function emotiBound(v: number, min: number, max: number): number {
  if (!Number.isSafeInteger(v) || v < min || v > max)
    throw new EmotiBitError("input");
  return v;
}
function uint(s: string, max: number): number {
  if (!/^\d{1,10}$/.test(s)) throw new EmotiBitError("format");
  const n = Number(s);
  if (n > max) throw new EmotiBitError("format");
  return n;
}
/** One newline-delimited native CSV packet. Payload is not RFC4180 CSV: commas/quotes/newlines in user text require the vendor's own representation. */
export function decodeEmotiBitPacket(bytes: Uint8Array): EmotiBitPacket {
  if (
    !(bytes instanceof Uint8Array) ||
    !(bytes.buffer instanceof ArrayBuffer) ||
    !bytes.length ||
    bytes.length > 65507
  )
    throw new EmotiBitError("capacity");
  let text: string;
  try {
    text = utf8.decode(bytes);
  } catch {
    throw new EmotiBitError("format");
  }
  const terminated = text.endsWith("\n");
  if (terminated) text = text.slice(0, -1);
  if (text.includes("\n") || text.includes("\r") || text.includes("\0"))
    throw new EmotiBitError("format");
  const values: string[] = [];
  let at = 0;
  for (let i = 0; i < 5; i++) {
    const comma = text.indexOf(",", at);
    if (comma < 0) throw new EmotiBitError("format");
    values.push(text.slice(at, comma));
    at = comma + 1;
  }
  const comma = text.indexOf(",", at);
  values.push(comma < 0 ? text.slice(at) : text.slice(at, comma));
  const payload = comma < 0 ? "" : text.slice(comma + 1);
  if (!/^[\x21-\x7e]{2}$/.test(values[3]) || values[3].includes(","))
    throw new EmotiBitError("format");
  const header: EmotiBitHeader = {
    timestamp: uint(values[0], 4294967295),
    packetNumber: uint(values[1], 65535),
    dataLength: uint(values[2], 65535),
    typeTag: values[3],
    protocolVersion: uint(values[4], 255),
    dataReliability: uint(values[5], 255),
  };
  const tokens = comma < 0 ? [] : payload.split(",");
  return {
    header,
    raw: new Uint8Array(bytes),
    payload,
    tokens,
    truncated: payload.includes("\x19"),
    terminated,
  };
}
/** Datagram boundaries are authoritative. Never join fragments across UDP loss/reordering; each packet must end with LF. All parsing is bounded before projecting any signal. */
export function decodeEmotiBitDatagram(
  bytes: Uint8Array,
  options: {
    readonly maxDatagramBytes?: number;
    readonly maxPacketsPerDatagram?: number;
  } = {},
): readonly EmotiBitPacket[] {
  const max = emotiBound(options.maxDatagramBytes ?? 65507, 32, 65507),
    maxPackets = emotiBound(options.maxPacketsPerDatagram ?? 256, 1, 4096);
  if (
    !(bytes instanceof Uint8Array) ||
    !(bytes.buffer instanceof ArrayBuffer) ||
    !bytes.length ||
    bytes.length > max
  )
    throw new EmotiBitError("capacity");
  if (bytes[bytes.length - 1] !== 10) throw new EmotiBitError("format");
  const packets: EmotiBitPacket[] = [];
  let start = 0;
  for (let i = 0; i < bytes.length; i++)
    if (bytes[i] === 10) {
      if (packets.length === maxPackets) throw new EmotiBitError("capacity");
      if (i === start) throw new EmotiBitError("format");
      packets.push(decodeEmotiBitPacket(bytes.subarray(start, i + 1)));
      start = i + 1;
    }
  return packets;
}
/** Protocol1 scalar projection. Text,composite,unknown/future-version and native truncated payloads remain raw. Known scalar length/lexical faults reject,never fill or guess. */
export function emotiBitSignal(
  packet: EmotiBitPacket,
  info?: EmotiBitInfoFile,
): EmotiBitSignal | undefined {
  const h = packet.header;
  if (h.protocolVersion !== 1 || !signalTags.has(h.typeTag) || packet.truncated)
    return undefined;
  let tokens = packet.tokens;
  if (tokens.length === h.dataLength + 1 && tokens.at(-1) === "")
    tokens = tokens.slice(0, -1);
  if (tokens.length !== h.dataLength) throw new EmotiBitError("format");
  const samples = new Float64Array(tokens.length),
    finite = new Uint8Array(tokens.length);
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (/^[+-]?nan$/i.test(t)) samples[i] = NaN;
    else if (/^[+-]?(?:inf|infinity)$/i.test(t))
      samples[i] = t.startsWith("-") ? -Infinity : Infinity;
    else {
      if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(t))
        throw new EmotiBitError("format");
      samples[i] = Number(t);
      if (!Number.isFinite(samples[i])) throw new EmotiBitError("format");
    }
    finite[i] = Number.isFinite(samples[i]) ? 1 : 0;
  }
  return {
    tag: h.typeTag as EmotiBitSignalTag,
    header: h,
    samples,
    finite,
    unit: "native-unspecified",
    metadata: info ? emotiBitChannelInfo(info, h.typeTag) : undefined,
    raw: packet,
  };
}
/** Existing canonical event rows; packet clock has no per-sample offsets and may wrap/reset. Native user/control/log payloads remain on raw. */
export function emotiBitEvents(
  batch: EmotiBitBatch,
): HealthEventBatch<EmotiBitPacket> {
  const raw = batch.packets.filter(
    (p) => p.header.protocolVersion === 1 && !signalTags.has(p.header.typeTag),
  );
  return {
    data: {
      events: raw.map((p) => ({
        clock: {
          kind: "device" as const,
          value: p.header.timestamp,
          unit: "native-header-tick",
          clockId:
            JSON.stringify([batch.source.connectionId, batch.source.deviceId]) +
            ":header",
        },
        code: { system: "emotibit:packet-type", value: p.header.typeTag },
      })),
    },
    raw,
    done: false,
  };
}
