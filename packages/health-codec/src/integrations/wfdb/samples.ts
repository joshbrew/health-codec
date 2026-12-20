import { WfdbError } from "./types.js";
import type { WfdbChannelBlock, WfdbPhysical, WfdbHeader } from "./types.js";
export const wfdbSampleFormats = Object.freeze([
  0, 8, 16, 24, 32, 61, 80, 160, 212, 310, 311,
] as const);
export const sentinel = (format: number): number | null =>
  format === 8
    ? null
    : ((
        {
          0: 0,
          16: -32768,
          24: -8388608,
          32: -2147483648,
          61: -32768,
          80: -128,
          160: -32768,
          212: -2048,
          310: -512,
          311: -512,
          508: -128,
          516: -32768,
          524: -8388608,
        } as Record<number, number>
      )[format] ?? null);
export function encodedBytes(n: number, format: number): number {
  if (format === 212) return Math.floor(n / 2) * 3 + (n % 2 ? 2 : 0);
  if (format === 310) return Math.floor(n / 3) * 4 + [0, 2, 4][n % 3];
  if (format === 311) return Math.floor(n / 3) * 4 + [0, 2, 3][n % 3];
  const width = (
    { 8: 1, 16: 2, 24: 3, 32: 4, 61: 2, 80: 1, 160: 2 } as Record<
      number,
      number
    >
  )[format];
  if (!width) throw new WfdbError("unsupported");
  return n * width;
}
export function packedRange(start: number, count: number, format: number) {
  const pack = format === 212 ? 2 : format === 310 || format === 311 ? 3 : 1,
    first = Math.floor(start / pack) * pack,
    offset = encodedBytes(first, format);
  return {
    offset,
    bytes: encodedBytes(start + count, format) - offset,
    skip: start - first,
  };
}
/** Independent packed scalar decode; format8 returns signed differences, not reconstructed amplitudes. */
export function decodeWfdbSamples(
  bytes: Uint8Array,
  format: number,
  count: number,
  sampleOffset = 0,
): Int32Array {
  if (
    !(bytes instanceof Uint8Array) ||
    (typeof SharedArrayBuffer !== "undefined" &&
      bytes.buffer instanceof SharedArrayBuffer) ||
    !Number.isSafeInteger(count) ||
    count < 0 ||
    count > 16777216 ||
    !Number.isSafeInteger(sampleOffset) ||
    sampleOffset < 0 ||
    sampleOffset > 2
  )
    throw new WfdbError("input");
  if (!wfdbSampleFormats.includes(format as never) || format === 0)
    throw new WfdbError("unsupported");
  if (bytes.length < encodedBytes(count + sampleOffset, format))
    throw new WfdbError("truncated");
  const out = new Int32Array(count),
    v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  for (let k = 0; k < count; k++) {
    const i = k + sampleOffset;
    let n: number;
    switch (format) {
      case 8:
        n = v.getInt8(i);
        break;
      case 80:
        n = bytes[i] - 128;
        break;
      case 16:
        n = v.getInt16(i * 2, true);
        break;
      case 61:
        n = v.getInt16(i * 2, false);
        break;
      case 160:
        n = v.getUint16(i * 2, true) - 32768;
        break;
      case 24:
        n =
          ((bytes[i * 3] |
            (bytes[i * 3 + 1] << 8) |
            (bytes[i * 3 + 2] << 16)) <<
            8) >>
          8;
        break;
      case 32:
        n = v.getInt32(i * 4, true);
        break;
      case 212: {
        const p = Math.floor(i / 2) * 3;
        n =
          i % 2
            ? bytes[p + 2] | ((bytes[p + 1] & 240) << 4)
            : bytes[p] | ((bytes[p + 1] & 15) << 8);
        n = (n << 20) >> 20;
        break;
      }
      case 310: {
        const p = Math.floor(i / 3) * 4,
          a = bytes[p] | ((bytes[p + 1] ?? 0) << 8),
          b = (bytes[p + 2] ?? 0) | ((bytes[p + 3] ?? 0) << 8);
        n =
          i % 3 === 0
            ? (a >> 1) & 1023
            : i % 3 === 1
              ? (b >> 1) & 1023
              : ((a >> 11) & 31) | (((b >> 11) & 31) << 5);
        n = (n << 22) >> 22;
        break;
      }
      case 311: {
        const p = Math.floor(i / 3) * 4,
          b =
            (bytes[p] ?? 0) |
            ((bytes[p + 1] ?? 0) << 8) |
            ((bytes[p + 2] ?? 0) << 16) |
            ((bytes[p + 3] ?? 0) << 24);
        n = (((b >> ((i % 3) * 10)) & 1023) << 22) >> 22;
        break;
      }
      default:
        throw new WfdbError("unsupported");
    }
    out[k] = n;
  }
  return out;
}
/** Explicit affine projection. Unknown gain remains uncalibrated unless the caller requests WFDB's conventional200 counts/unit fallback. Missing samples become NaN only in this owned projection. */
export function wfdbPhysical(
  channel: WfdbChannelBlock,
  options: { readonly useConventionalGain?: boolean } = {},
): WfdbPhysical {
  const s = channel.signal,
    calibrated = s.gain !== null && s.gain !== 0,
    gain = calibrated ? s.gain : options.useConventionalGain ? 200 : null,
    values = new Float64Array(channel.digital.length);
  for (let i = 0; i < values.length; i++)
    values[i] =
      channel.valid[i] && gain !== null
        ? (channel.digital[i] - s.baseline) / gain
        : NaN;
  return Object.freeze({
    values,
    unit: s.unit ?? null,
    conventionalUnit: "mV",
    calibrated,
    gain,
    baseline: s.baseline,
    rule: "(digital-baseline)/gain",
  });
}
/** Exact relative time from the lexical frame frequency; no wall time, timezone or annotation-frequency assumption. */
export function wfdbFrameTime(
  header: WfdbHeader,
  frame: bigint,
): { readonly numerator: bigint; readonly denominator: bigint } {
  if (typeof frame !== "bigint") throw new WfdbError("input");
  const m = /^\+?(\d*)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/.exec(
    header.frameRateText,
  );
  if (!m || (!m[1] && !m[2])) throw new WfdbError("format");
  const exp = Number(m[3] ?? 0) - (m[2]?.length ?? 0);
  if (Math.abs(exp) > 1024) throw new WfdbError("bounds");
  let n = frame * (exp < 0 ? 10n ** BigInt(-exp) : 1n),
    d =
      BigInt((m[1] ?? "") + (m[2] ?? "")) * (exp > 0 ? 10n ** BigInt(exp) : 1n);
  if (d <= 0n) throw new WfdbError("format");
  let a = n < 0n ? -n : n,
    b = d;
  while (b) {
    const t = a % b;
    a = b;
    b = t;
  }
  return Object.freeze({ numerator: n / a, denominator: d / a });
}
