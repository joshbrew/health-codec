import { ViatomError } from "../types.js";
import { viatomBytes } from "../codec.js";

/** Classic command1C:two-byte record count,then count nine-byte IR/red/motion rows.
 * Native optical words are unsigned LE32;SDK Java int views are retained separately.
 * This is not the classic1B display waveform or an automatic S3 stream.
 */
export interface ViatomRawPpgSamples {
  readonly kind: "samples";
  readonly profile: "oxy-raw-ppg-sdk139";
  readonly command: 28;
  readonly count: number;
  readonly infrared: Uint32Array;
  readonly red: Uint32Array;
  /** Zero-copy signed view of infrared.buffer;mutating either view changes both. Native raw bytes remain independent. */
  readonly infraredSdkSigned: Int32Array;
  /** Zero-copy signed view of red.buffer;mutating either view changes both. */
  readonly redSdkSigned: Int32Array;
  /** One original u8 motion value per optical pair,not calibrated XYZ acceleration. */
  readonly motion: Uint8Array;
  readonly unit: "native-count";
  /** Manufacturer's stated nominal rate;not an observed clock or continuity guarantee. */
  readonly nominalSampleRateHz: 150;
  readonly cadenceVerified: false;
  readonly continuity: "not-established";
  /** Complete native payload,including count;no padding,trimming or signal processing. */
  readonly raw: Uint8Array;
}
/** The reviewed dispatcher classifies successful payloads of at most10 bytes as a short response.
 * Its contents are unestablished;this result carries no fabricated zero samples or start/stop claim.
 */
export interface ViatomRawPpgAcknowledgement {
  readonly kind: "acknowledgement";
  readonly profile: "oxy-raw-ppg-sdk139";
  readonly command: 28;
  readonly raw: Uint8Array;
}
export type ViatomRawPpg = ViatomRawPpgSamples | ViatomRawPpgAcknowledgement;

/** Decodes a selected plaintext command1C payload,not a transport frame.
 * Requires exact count/byte agreement before allocating channel arrays;short replies remain opaque.
 */
export function decodeViatomRawPpg(input: Uint8Array): ViatomRawPpg {
  const raw = viatomBytes(input),
    base = {
      profile: "oxy-raw-ppg-sdk139" as const,
      command: 28 as const,
      raw,
    };
  if (raw.length <= 10) return { ...base, kind: "acknowledgement" };
  return {
    ...base,
    kind: "samples",
    ...readViatomOpticalRows(raw),
    unit: "native-count",
    nominalSampleRateHz: 150,
    cadenceVerified: false,
    continuity: "not-established",
  };
}
/** Internal canonical nine-byte optical row parser;S3 zero-row bodies are valid and differ from classic short acknowledgements. */
export function readViatomOpticalRows(raw: Uint8Array) {
  if (raw.length < 2) throw new ViatomError("format");
  const view = new DataView(raw.buffer, raw.byteOffset, raw.byteLength),
    count = view.getUint16(0, true);
  if (raw.length !== 2 + count * 9) throw new ViatomError("format");
  const infrared = new Uint32Array(count),
    red = new Uint32Array(count),
    infraredSdkSigned = new Int32Array(infrared.buffer),
    redSdkSigned = new Int32Array(red.buffer),
    motion = new Uint8Array(count);
  for (let i = 0, p = 2; i < count; i++, p += 9) {
    infrared[i] = view.getUint32(p, true);
    red[i] = view.getUint32(p + 4, true);
    motion[i] = raw[p + 8];
  }
  return { count, infrared, red, infraredSdkSigned, redSdkSigned, motion };
}
