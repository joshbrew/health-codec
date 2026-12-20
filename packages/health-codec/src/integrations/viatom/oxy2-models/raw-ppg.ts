import { viatomBytes } from "../codec.js";
import {
  readViatomOpticalRows,
  type ViatomRawPpgSamples,
} from "../oxy-models/raw-ppg.js";
/** Selected OxyII command05 response. A two-byte zero count is valid data; classic short-ACK semantics do not apply. */
export interface ViatomOxy2Ppg extends Omit<
  ViatomRawPpgSamples,
  "profile" | "command" | "nominalSampleRateHz"
> {
  readonly profile: "oxy2-raw-ppg-sdk139";
  readonly command: 5;
  /** No verified rate for this demand path. */
  readonly nominalSampleRateHz: null;
}
/** Strict LE16 count followed by exact nine-byte IR LE32/red LE32/motion rows. Preserves source words and zero-copy signed SDK views. */
export function decodeViatomOxy2Ppg(input: Uint8Array): ViatomOxy2Ppg {
  const raw = viatomBytes(input);
  return {
    kind: "samples",
    profile: "oxy2-raw-ppg-sdk139",
    command: 5,
    ...readViatomOpticalRows(raw),
    unit: "native-count",
    nominalSampleRateHz: null,
    cadenceVerified: false,
    continuity: "not-established",
    raw,
  };
}
