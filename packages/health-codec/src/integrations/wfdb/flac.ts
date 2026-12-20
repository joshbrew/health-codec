import { WfdbError } from "./types.js";
import type { WfdbFlacInfo } from "./types.js";
export const wfdbFlacFormats = Object.freeze([508, 516, 524] as const);
/** Parse only the42-byte FLAC prefix. Codec selection is explicit;WFDB's clock is never replaced by the audio sample-rate field. RFC9639 section8.2. */
export function parseWfdbFlacInfo(bytes: Uint8Array): WfdbFlacInfo {
  if (
    !(bytes instanceof Uint8Array) ||
    (typeof SharedArrayBuffer !== "undefined" &&
      bytes.buffer instanceof SharedArrayBuffer)
  )
    throw new WfdbError("input");
  if (bytes.length < 42) throw new WfdbError("truncated");
  if (
    bytes[0] !== 102 ||
    bytes[1] !== 76 ||
    bytes[2] !== 97 ||
    bytes[3] !== 67 ||
    (bytes[4] & 127) !== 0 ||
    bytes[5] !== 0 ||
    bytes[6] !== 0 ||
    bytes[7] !== 34
  )
    throw new WfdbError("format");
  const raw = bytes.slice(0, 42),
    v = new DataView(raw.buffer),
    min = v.getUint16(8),
    max = v.getUint16(10),
    rate = (raw[18] << 12) | (raw[19] << 4) | (raw[20] >> 4),
    channels = ((raw[20] >> 1) & 7) + 1,
    bits = (((raw[20] & 1) << 4) | (raw[21] >> 4)) + 1;
  let samples = BigInt(raw[21] & 15);
  for (let i = 22; i < 26; i++) samples = (samples << 8n) | BigInt(raw[i]);
  if (min < 16 || max < min || bits < 4) throw new WfdbError("format");
  return Object.freeze({
    channels,
    bitsPerSample: bits,
    sampleRateHz: rate,
    samples: samples === 0n ? null : samples,
    minBlockSize: min,
    maxBlockSize: max,
    md5: raw.slice(26, 42),
    raw,
  });
}
