import { createViatomFixedFrameDecoder } from "../fixed-frame.js";
import { ViatomError } from "../types.js";
import { viatomBytes } from "../codec.js";
import type { ViatomAd5Data, ViatomAd5Frame } from "./types.js";
/** Strict fixed17 FF FC stream with shared bounded framing;payload policy remains AD5-specific. */
export function createViatomAd5Decoder() {
  return createViatomFixedFrameDecoder<ViatomAd5Frame>(
    17,
    [255, 252],
    (raw) => ({
      family: "ad5",
      command: raw[2],
      raw,
      payload: raw.slice(2),
      integrity: "header-only-no-checksum",
    }),
  );
}
/** Source parses every17-byte report regardless of command;all ignored bytes retained. No synthetic channel roles,units,invalidity or timestamps. */
export function decodeViatomAd5Data(frame: ViatomAd5Frame): ViatomAd5Data {
  if (
    !frame ||
    frame.family !== "ad5" ||
    frame.integrity !== "header-only-no-checksum"
  )
    throw new ViatomError("input");
  const raw = viatomBytes(frame.raw, 17, 17);
  if (raw[0] !== 255 || raw[1] !== 252 || frame.command !== raw[2])
    throw new ViatomError("format");
  const serialBytes = raw.slice(3, 11);
  let serial: string | null;
  try {
    serial = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true })
      .decode(serialBytes)
      .replace(/^[\u0000-\u0020]+|[\u0000-\u0020]+$/g, "");
  } catch {
    serial = null;
  }
  return {
    kind: "heart-rate",
    raw,
    command: raw[2],
    serialBytes,
    serial,
    serialUtf8Valid: serial !== null,
    hr1: raw[11],
    hr2: raw[12],
    unparsedTail: raw.slice(13),
  };
}
/** Finite source controls only;no arbitrary command writer/checksum is inferred. */
export function encodeViatomAd5Control(
  control: "start-realtime" | "stop-realtime",
): Uint8Array {
  if (control === "start-realtime")
    return Uint8Array.of(255, 253, 0, 0, 0, 0, 0, 0, 0, 0, 252);
  if (control === "stop-realtime") return Uint8Array.of(255, 250, 10, 10);
  throw new ViatomError("input");
}
