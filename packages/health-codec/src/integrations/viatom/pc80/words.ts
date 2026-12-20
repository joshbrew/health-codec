import { ViatomError } from "../types.js";
import { viatomBytes } from "../codec.js";
/** Internal canonical raw16/low12 projection for live and fixed SCP samples. No display gain multiplication. */
export function pc80Words(
  input: Uint8Array,
  scale: number | null,
  divisor?: number,
) {
  const raw = viatomBytes(input, 0, 8192);
  if (
    raw.length % 2 ||
    (scale !== null && (!Number.isFinite(scale) || scale <= 0))
  )
    throw new ViatomError("input");
  const d = new DataView(raw.buffer),
    n = raw.length / 2,
    rawWords = new Uint16Array(n),
    values = new Uint16Array(n),
    millivolts = scale === null ? null : new Float64Array(n);
  for (let i = 0; i < n; i++) {
    rawWords[i] = d.getUint16(i * 2, true);
    values[i] = rawWords[i] & 4095;
    if (millivolts)
      millivolts[i] = divisor
        ? (values[i] - 2048) / divisor
        : (values[i] - 2048) * scale!;
  }
  return { rawWords, values, millivolts, raw };
}
