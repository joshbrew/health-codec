import { EmotiBitError, type EmotiBitPacket } from "./types.js";
import { decodeEmotiBitPacket, emotiBound } from "./codec.js";
export type EmotiBitPowerMode =
  "normal" | "low" | "maximum-low" | "wireless-off" | "hibernate";
export const emotiBitPowerTags = {
  normal: "MN",
  low: "ML",
  "maximum-low": "MM",
  "wireless-off": "MO",
  hibernate: "MH",
} as const;
export type EmotiBitHostTag =
  | "HE"
  | "EC"
  | "PN"
  | "MN"
  | "ML"
  | "MM"
  | "MO"
  | "MH"
  | "RB"
  | "RE"
  | "ED"
  | "TL"
  | "TU"
  | "AK";
export interface EmotiBitHello {
  readonly deviceId: string;
  readonly dataPort: number;
  readonly available: boolean;
  readonly raw: EmotiBitPacket;
}
export interface EmotiBitPong {
  readonly dataPort: number;
  readonly raw: EmotiBitPacket;
}
export interface EmotiBitCommandReceipt {
  /** TCP callback confirms only local transport write,not sensor/SD-card/power acceptance. */ readonly data: {
    readonly tag: EmotiBitHostTag;
    readonly written: true;
    readonly acknowledged: false;
  };
  readonly raw: Uint8Array;
}
/** Native host packet writer. This is an external wire codec,not another application data format. Does not send or install anything. */
export function encodeEmotiBitHostPacket(
  tag: EmotiBitHostTag,
  sequence: number,
  timestamp: number,
  payload: readonly string[] = [],
): Uint8Array {
  if (
    ![
      "HE",
      "EC",
      "PN",
      "MN",
      "ML",
      "MM",
      "MO",
      "MH",
      "RB",
      "RE",
      "ED",
      "TL",
      "TU",
      "AK",
    ].includes(tag)
  )
    throw new EmotiBitError("input");
  emotiBound(sequence, 0, 65535);
  emotiBound(timestamp, 0, 4294967295);
  if (
    !Array.isArray(payload) ||
    payload.length > 16 ||
    payload.some((v) => typeof v !== "string" || /[\x00-\x1f,]/.test(v))
  )
    throw new EmotiBitError("input");
  const count = payload.length;
  if (
    (["HE", "MN", "ML", "MM", "MO", "MH", "RE", "ED"].includes(tag) &&
      count !== 0) ||
    (tag === "EC" &&
      (count !== 4 || payload[0] !== "CP" || payload[2] !== "DP")) ||
    (tag === "PN" && (count !== 2 || payload[0] !== "DP")) ||
    (["RB", "TL", "TU"].includes(tag) && count !== 1) ||
    (tag === "AK" &&
      (count !== 2 ||
        payload[1] !== "RD" ||
        !/^\d+$/.test(payload[0]) ||
        Number(payload[0]) > 65535))
  )
    throw new EmotiBitError("input");
  if (tag === "EC") {
    port(payload[1], "input");
    port(payload[3], "input");
  }
  if (tag === "PN") port(payload[1], "input");
  if (
    tag === "RB" &&
    (!/^[A-Za-z0-9][A-Za-z0-9_.-]{0,79}$/.test(payload[0]) ||
      payload[0].includes(".."))
  )
    throw new EmotiBitError("input");
  if (
    (tag === "TL" || tag === "TU") &&
    !/^\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}-\d{6}$/.test(payload[0])
  )
    throw new EmotiBitError("input");
  const bytes = new TextEncoder().encode(
    `${timestamp},${sequence},${count},${tag},1,100${count ? "," + payload.join(",") : ""}\n`,
  );
  if (bytes.length > 255) throw new EmotiBitError("capacity");
  return bytes;
}
function port(s: string, code: "format" | "input" = "format"): number {
  if (!/^\d{1,5}$/.test(s) || Number(s) < 1 || Number(s) > 65535)
    throw new EmotiBitError(code);
  return Number(s);
}
function pairs(packet: EmotiBitPacket): Record<string, string> {
  if (
    packet.header.protocolVersion !== 1 ||
    packet.truncated ||
    packet.tokens.length > 32
  )
    throw new EmotiBitError("format");
  const tokens =
    packet.tokens.at(-1) === "" ? packet.tokens.slice(0, -1) : packet.tokens;
  if (tokens.length % 2) throw new EmotiBitError("format");
  const out: Record<string, string> = Object.create(null);
  for (let i = 0; i < tokens.length; i += 2) {
    if (!tokens[i] || Object.hasOwn(out, tokens[i]))
      throw new EmotiBitError("format");
    out[tokens[i]] = tokens[i + 1];
  }
  return out;
}
/** Audited firmware HH reports dataLength0 despite its DP/DI payload. The keyed payload is authoritative at this boundary. */
export function emotiBitHello(packet: EmotiBitPacket): EmotiBitHello {
  if (packet.header.typeTag !== "HH") throw new EmotiBitError("format");
  const p = pairs(packet);
  if (
    !p.DI ||
    p.DI.length > 128 ||
    /[\x00-\x1f]/.test(p.DI) ||
    p.DP === undefined
  )
    throw new EmotiBitError("format");
  const dataPort = p.DP === "-1" ? -1 : port(p.DP);
  return { deviceId: p.DI, dataPort, available: dataPort === -1, raw: packet };
}
export function emotiBitPong(packet: EmotiBitPacket): EmotiBitPong {
  if (packet.header.typeTag !== "PO") throw new EmotiBitError("format");
  const p = pairs(packet);
  return { dataPort: port(p.DP), raw: packet };
}
/** Decode one complete host/firmware control line using the same authoritative native packet parser. */
export function decodeEmotiBitControl(bytes: Uint8Array): EmotiBitPacket {
  const p = decodeEmotiBitPacket(bytes);
  if (!p.terminated || p.header.protocolVersion !== 1)
    throw new EmotiBitError("format");
  return p;
}
