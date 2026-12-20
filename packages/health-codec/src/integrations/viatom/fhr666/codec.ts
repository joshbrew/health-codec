import { ViatomError } from "../types.js";
import { viatomBound, viatomBytes } from "../codec.js";
import { viatomSdkSignedByteText } from "../sdk-text.js";
import type { ViatomFhr666Frame, ViatomFhr666Data } from "./types.js";
function frameLength(declared: number) {
  return 4 + declared + (declared === 15 ? 1 : 0);
}
/** Selected source length15 quirk is explicit;header/length only,no inferred checksum/trailer semantics or resync scan. */
export function createViatomFhr666Decoder(maxFrameBytes = 4099) {
  const max = viatomBound(maxFrameBytes, 7, 4099),
    scratch = new Uint8Array(max);
  let used = 0,
    expected = 4,
    failed = false,
    ended = false,
    frames = 0;
  return {
    get bufferedBytes() {
      return used;
    },
    reset() {
      scratch.fill(0);
      used = 0;
      expected = 4;
      failed = ended = false;
      frames = 0;
    },
    finish() {
      if (failed || ended) throw new ViatomError("closed");
      if (used) {
        failed = true;
        throw new ViatomError("format");
      }
      ended = true;
      return { frames };
    },
    push(input: Uint8Array): readonly ViatomFhr666Frame[] {
      if (failed || ended) throw new ViatomError("closed");
      try {
        const bytes = viatomBytes(input, 0, 65536),
          out: ViatomFhr666Frame[] = [];
        for (const b of bytes) {
          if ((used === 0 && b !== 165) || (used === 1 && b !== 90))
            throw new ViatomError("format");
          if (used === max) throw new ViatomError("capacity");
          scratch[used++] = b;
          if (used === 4) {
            const length = ((scratch[2] & 15) << 8) | scratch[3];
            if (length < 3) throw new ViatomError("format");
            expected = frameLength(length);
            if (expected > max) throw new ViatomError("capacity");
          }
          if (used === expected) {
            if (out.length === 256) throw new ViatomError("capacity");
            const raw = scratch.slice(0, used),
              declaredLengthRaw = ((raw[2] & 15) << 8) | raw[3];
            out.push({
              family: "fhr666",
              command: raw[4],
              declaredLengthRaw,
              lengthFlagsRaw: raw[2] & 240,
              length15ExtraByte: declaredLengthRaw === 15,
              raw,
              payload: raw.slice(5, -2),
              trailerRaw: raw.slice(-2),
              integrity: "header-length-only-no-checksum",
            });
            used = 0;
            expected = 4;
            frames++;
          }
        }
        return out;
      } catch (e) {
        failed = true;
        throw e;
      }
    },
  };
}
/** Full source status/audio/opaque payloads;truncated status reports stay opaque instead of source default values. */
export function decodeViatomFhr666Data(
  frame: ViatomFhr666Frame,
): ViatomFhr666Data {
  if (
    !frame ||
    frame.family !== "fhr666" ||
    frame.integrity !== "header-length-only-no-checksum"
  )
    throw new ViatomError("input");
  const all = viatomBytes(frame.raw, 7, 4099),
    length = ((all[2] & 15) << 8) | all[3];
  if (
    all[0] !== 165 ||
    all[1] !== 90 ||
    length < 3 ||
    all.length !== frameLength(length) ||
    frame.command !== all[4] ||
    frame.declaredLengthRaw !== length ||
    frame.length15ExtraByte !== (length === 15) ||
    frame.lengthFlagsRaw !== (all[2] & 240)
  )
    throw new ViatomError("format");
  const raw = all.slice(5, -2),
    command = all[4];
  if (command === 10)
    return {
      kind: "audio",
      raw,
      encoding: "unspecified",
      sampleRateHz: null,
      channels: null,
    };
  if (command !== 4 || raw.length < 11)
    return {
      kind: "opaque",
      command,
      raw,
      reason: command === 4 ? "short-info" : "unknown-command",
    };
  const deviceNameBytes = raw.slice(1, 5),
    heartRateRaw = raw[7],
    volumeRaw = raw[8],
    strengthRaw = raw[9],
    batteryLevelRaw = raw[10];
  return {
    kind: "info",
    raw,
    unparsedPrefixRaw: raw[0],
    deviceNameBytes,
    deviceName: viatomSdkSignedByteText(deviceNameBytes),
    deviceNameEncoding: "sdk-signed-byte-java-char",
    unparsedMiddle: raw.slice(5, 7),
    heartRateRaw,
    volumeRaw,
    strengthRaw,
    batteryLevelRaw,
    outsideDocumentedRange: {
      heartRate: heartRateRaw < 60 || heartRateRaw > 240,
      volume: volumeRaw > 6,
      strength: strengthRaw > 2,
      battery: batteryLevelRaw > 6,
    },
    extensions: raw.slice(11),
  };
}
