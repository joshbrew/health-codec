import { ViatomError } from "../types.js";
import { viatomBound, viatomBytes } from "../codec.js";
import type { ViatomVtm20fFrame, ViatomVtm20fData } from "./types.js";
/** SourceFE/u8-total-length;fixed255-byte maximum scratch,no speculative resync/checksum. */
export function createViatomVtm20fDecoder(maxFrameBytes = 255) {
  const max = viatomBound(maxFrameBytes, 4, 255),
    scratch = new Uint8Array(max);
  let used = 0,
    expected = 2,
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
      expected = 2;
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
    push(input: Uint8Array): readonly ViatomVtm20fFrame[] {
      if (failed || ended) throw new ViatomError("closed");
      try {
        const bytes = viatomBytes(input, 0, 65536),
          out: ViatomVtm20fFrame[] = [];
        for (const b of bytes) {
          if (!used && b !== 254) throw new ViatomError("format");
          if (used === max) throw new ViatomError("capacity");
          scratch[used++] = b;
          if (used === 2) {
            expected = scratch[1];
            if (expected < 4) throw new ViatomError("format");
            if (expected > max) throw new ViatomError("capacity");
          }
          if (used === expected) {
            if (out.length === 256) throw new ViatomError("capacity");
            const raw = scratch.slice(0, used);
            out.push({
              family: "vtm20f",
              command: raw[2],
              declaredLengthRaw: raw[1],
              raw,
              payload: raw.slice(3, -1),
              trailerRaw: raw.slice(-1),
              integrity: "header-length-only-no-checksum",
            });
            used = 0;
            expected = 2;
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
/** Complete source fields/float projections,one raw waveform point and opaque unsupported/short records. */
export function decodeViatomVtm20fData(
  frame: ViatomVtm20fFrame,
): ViatomVtm20fData {
  if (
    !frame ||
    frame.family !== "vtm20f" ||
    frame.integrity !== "header-length-only-no-checksum"
  )
    throw new ViatomError("input");
  const all = viatomBytes(frame.raw, 4, 255);
  if (
    all[0] !== 254 ||
    all[1] !== all.length ||
    frame.declaredLengthRaw !== all[1] ||
    frame.command !== all[2]
  )
    throw new ViatomError("format");
  const raw = all.slice(3, -1),
    command = all[2];
  if (command === 85 && raw.length >= 6) {
    const pulseRateRaw = (raw[0] << 8) | raw[1],
      spo2Raw = raw[2],
      perfusionIndexRaw = (raw[3] << 8) | raw[4],
      perfusionIndexPercent = perfusionIndexRaw / 1000;
    return {
      kind: "parameters",
      raw,
      pulseRateRaw,
      spo2Raw,
      perfusionIndexRaw,
      perfusionIndexPercent,
      sdkPerfusionIndexPercent: Math.fround(perfusionIndexPercent),
      sequenceRaw: raw[5],
      invalid: {
        pulse: pulseRateRaw === 0,
        oxygen: spo2Raw === 0,
        perfusionIndex: perfusionIndexRaw === 0,
      },
      outsideDocumentedRange: {
        pulse: pulseRateRaw > 511,
        oxygen: spo2Raw > 100,
        perfusionIndex: perfusionIndexPercent > 25.5,
      },
      documentedNominalRateHz: 1,
      extensions: raw.slice(6),
    };
  }
  if (command === 86 && raw.length >= 4) {
    const flagsRaw = raw[1];
    return {
      kind: "wave",
      raw,
      waveRaw: raw[0],
      flagsRaw,
      unknownFlagsRaw: flagsRaw & 240,
      pulseSound: (flagsRaw & 1) !== 0,
      sensorOff: (flagsRaw & 2) !== 0,
      disturb: (flagsRaw & 4) !== 0,
      lowPi: (flagsRaw & 8) !== 0,
      barChartRaw: raw[2],
      sequenceRaw: raw[3],
      extensions: raw.slice(4),
      unit: "native-count",
      documentedNominalRateHz: 50,
    };
  }
  return {
    kind: "opaque",
    command,
    raw,
    reason:
      command === 85
        ? "short-parameters"
        : command === 86
          ? "short-wave"
          : "unknown-command",
  };
}
