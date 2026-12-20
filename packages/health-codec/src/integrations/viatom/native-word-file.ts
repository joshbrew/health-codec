import { ViatomError } from "./types.js";

/** Native SDK1.3.9 doae.dofn header shared by BP3 pressure and OxyII PPG files.
 * Values are source metadata,not a channel map or calibration contract. */
export interface ViatomNativeWordConfig {
  readonly configSizeRaw: number;
  readonly sampleRateRaw: number;
  readonly sampleSizeRaw: number;
  readonly leadSizeRaw: number;
  readonly leadConfig: readonly [number, number, number, number];
  readonly waveConfig: readonly [number, number, number, number];
  readonly accuracyRaw: number;
  readonly maxValueRaw: number;
  readonly baselineRaw: number;
  readonly deviceTypeRaw: number;
  /** Trailing NULs removed;invalid UTF-8 yields null. Complete source bytes remain in header. */
  readonly serial: string | null;
  readonly layout: "sdk139-wide-v3" | "sdk139-u16";
  readonly wordBytes: 1 | 2 | 3 | 4;
  readonly sampleOrganization: "flat-native-words";
}
export interface ViatomNativeWordBlock {
  readonly values: Uint32Array;
  /** Zero-copy Java signed32 view for four-byte words;otherwise null. */
  readonly sdkSignedValues: Int32Array | null;
  readonly raw: Uint8Array;
  readonly unit: "native-count";
  readonly startWord: number;
  readonly clockBasis: "flat-word-index";
  readonly validity: "not-specified";
}
const utf8 = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
export function viatomNativeWordWidth(b: Uint8Array): 1 | 2 | 3 | 4 {
  if (b.length < 138) throw new ViatomError("format");
  if (b[0] !== 3) return 2;
  const mask = new DataView(b.buffer, b.byteOffset, b.byteLength).getUint32(
    35,
    true,
  );
  return mask === 0xffffffff
    ? 4
    : mask === 0xffffff
      ? 3
      : mask === 0xffff
        ? 2
        : 1;
}
export function decodeViatomNativeWordConfig(
  b: Uint8Array,
): ViatomNativeWordConfig {
  const wordBytes = viatomNativeWordWidth(b),
    d = new DataView(b.buffer, b.byteOffset, b.byteLength),
    wide = b[0] === 3,
    serialBytes = b.subarray(wide ? 48 : 42, wide ? 80 : 74);
  let end = serialBytes.length,
    serial: string | null;
  while (end && serialBytes[end - 1] === 0) end--;
  try {
    serial = utf8.decode(serialBytes.subarray(0, end));
  } catch {
    serial = null;
  }
  return {
    configSizeRaw: d.getUint16(10, true),
    sampleRateRaw: d.getUint16(16, true),
    sampleSizeRaw: d.getUint32(18, true),
    leadSizeRaw: b[22],
    leadConfig: [b[23], b[24], b[25], b[26]],
    waveConfig: [
      d.getUint16(27, true),
      d.getUint16(29, true),
      d.getUint16(31, true),
      d.getUint16(33, true),
    ],
    accuracyRaw: wide ? d.getUint32(35, true) : d.getUint16(35, true),
    maxValueRaw: wide ? d.getUint32(39, true) : d.getUint16(37, true),
    baselineRaw: wide ? d.getUint32(43, true) : d.getUint16(39, true),
    deviceTypeRaw: b[wide ? 47 : 41],
    serial,
    layout: wide ? "sdk139-wide-v3" : "sdk139-u16",
    wordBytes,
    sampleOrganization: "flat-native-words",
  };
}
/** Caller owns a bounded snapshot and validates alignment before this block conversion. */
export function readViatomNativeWords(
  raw: Uint8Array,
  wordBytes: 1 | 2 | 3 | 4,
  startWord: number,
): ViatomNativeWordBlock {
  if (raw.length % wordBytes) throw new ViatomError("format");
  const values = new Uint32Array(raw.length / wordBytes);
  for (let i = 0; i < values.length; i++) {
    let n = 0;
    for (let j = 0; j < wordBytes; j++)
      n += raw[i * wordBytes + j] * 2 ** (j * 8);
    values[i] = n;
  }
  return {
    values,
    sdkSignedValues: wordBytes === 4 ? new Int32Array(values.buffer) : null,
    raw,
    unit: "native-count",
    startWord,
    clockBasis: "flat-word-index",
    validity: "not-specified",
  };
}
