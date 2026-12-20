import { ViatomError } from "../types.js";
import { viatomBytes } from "../codec.js";
import type { SourceIdentity } from "../../../core/index.js";
import type { ViatomFrame } from "../types.js";
/** Selected SDK1.3.9 ER1 RT_AXIS09 payload. Native words are not an established XYZ/channel map or calibrated acceleration. */
export interface ViatomEr1Axis {
  readonly values: Int16Array;
  /** Native unsigned header byte;Hz/unit/clock semantics are not independently established. */
  readonly samplingRateRaw: number;
  /** Native unsigned word count at17;strict length18+2*count. */
  readonly samplingNum: number;
  readonly header: Uint8Array;
  readonly reserved: Uint8Array;
  readonly raw: Uint8Array;
  readonly unit: "native-count";
  readonly validity: "not-specified";
  readonly organization: "flat-axis-words";
  readonly axisOrder: null;
  readonly sampleRateHz: null;
}
export interface ViatomEr1AxisReading {
  readonly kind: "ecg-axis";
  readonly source: SourceIdentity;
  readonly family: "er1";
  /** Shared successful demand index across ECG and axis requests;not a sensor sample counter. */
  readonly index: number;
  readonly data: ViatomEr1Axis;
  readonly frame: ViatomFrame;
  readonly clock: { readonly kind: "utc-ms"; readonly timeMs: number };
  readonly clockBasis: "host-receipt";
}
/** Bounded18-byte header/u8 count/signed LE16 source words. No tail clipping,XYZ deinterleave,filtering or sentinel/scale inference. */
export function decodeViatomEr1Axis(input: Uint8Array): ViatomEr1Axis {
  const raw = viatomBytes(input, 18, 528),
    count = raw[17];
  if (raw.length !== 18 + count * 2) throw new ViatomError("format");
  const d = new DataView(raw.buffer),
    values = new Int16Array(count);
  for (let i = 0; i < count; i++) values[i] = d.getInt16(18 + i * 2, true);
  return {
    values,
    samplingRateRaw: raw[0],
    samplingNum: count,
    header: raw.slice(0, 18),
    reserved: raw.slice(1, 17),
    raw,
    unit: "native-count",
    validity: "not-specified",
    organization: "flat-axis-words",
    axisOrder: null,
    sampleRateHz: null,
  };
}
