import { ViatomError } from "./types.js";
/** Shared owned-body PC100/PC300 packed BP result. Unit/validity are not inferred from numeric magnitude. */
export function projectViatomPackedBp(raw: Uint8Array) {
  if (raw.length < 5) throw new ViatomError("format");
  return {
    kind: "blood-pressure" as const,
    raw,
    systolicRaw: ((raw[0] & 127) << 8) | raw[1],
    meanRaw: raw[2],
    diastolicRaw: raw[3],
    pulseRate: raw[4],
    flagsRaw: raw[0],
    irregularPulseRaw: (raw[0] >>> 7) as 0 | 1,
    extensions: raw.slice(5),
    pressureUnit: "unestablished" as const,
  };
}
