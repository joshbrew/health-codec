import { ViatomError, type ViatomOxy2Info } from "./types.js";
/** Internal fixed38-byte INFO extraction. Input is an owned snapshot supplied by the facade.
 * ASCII is strict for existing Oxy/BP profiles;PF uses SDK UTF-8 with an18-byte declared cap.
 * Truncated selected serial fields reject instead of emulating SDK array truncation.
 */
export function readViatomInfo38(
  raw: Uint8Array,
  serialPolicy: "ascii" | "sdk-utf8" = "ascii",
): Omit<ViatomOxy2Info, "family"> {
  if (raw.length < 38) throw new ViatomError("format");
  const sn = serialPolicy === "ascii" ? raw[37] : Math.min(raw[37], 18);
  if (sn > 18 || 38 + sn > raw.length) throw new ViatomError("format");
  const serialBytes = raw.slice(38, 38 + sn);
  if (serialPolicy === "ascii" && serialBytes.some((b) => b < 32 || b > 126))
    throw new ViatomError("format");
  const word = (bytes: Uint8Array, at: number) =>
    bytes[at] | (bytes[at + 1] << 8);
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
      second: raw[30],
    },
    maxPacketLength: word(raw, 31),
    serial: new TextDecoder().decode(serialBytes),
    serialBytes,
    raw,
  };
}
