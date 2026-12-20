import { ViatomError } from "../types.js";
import { viatomBound, viatomBytes } from "../codec.js";
import {
  viatomNativeWordWidth,
  decodeViatomNativeWordConfig,
  readViatomNativeWords,
  type ViatomNativeWordConfig,
  type ViatomNativeWordBlock,
} from "../native-word-file.js";
export type {
  ViatomNativeWordConfig,
  ViatomNativeWordBlock,
} from "../native-word-file.js";

export interface ViatomOxy2PpgRecordOptions {
  readonly profile: "oxy2-sdk139-ppg138";
  /** Exact source version and file type must be independently selected;no filename/model inference. */
  readonly expectedVersion: number;
  readonly expectedType: number;
  /** Default4MiB,hard64MiB;checked before copying. */
  readonly maxBytes?: number;
  /** Default2M,hard8M flat native words,not multichannel sample frames. */
  readonly maxWords?: number;
}
export interface ViatomOxy2PpgRecordHeader {
  readonly profile: "oxy2-sdk139-ppg138";
  readonly version: number;
  readonly fileType: number;
  readonly bytes: number;
  readonly words: number;
  /** Full138 bytes including reserved data;declared configSize does not move the body. */
  readonly header: Uint8Array;
  readonly config: ViatomNativeWordConfig;
  /** Unadjusted LE32 word at12;no host timezone subtraction or UTC assertion. */
  readonly timeRawSeconds: number;
  readonly clockBasis: "native-seconds-unresolved";
  /** Header rate is preserved as config.sampleRateRaw;flat-word timing/channel cadence is unestablished. */
  readonly sampleRateHz: null;
  readonly durationSeconds: null;
  readonly integrity: "unverified";
}
export interface ViatomOxy2PpgRecordBlock {
  readonly start: number;
  readonly count: number;
  readonly done: boolean;
  readonly ppg: ViatomNativeWordBlock;
}
export interface ViatomOxy2PpgRecording {
  readonly closed: boolean;
  /** Defensive snapshots;neither headers nor returned blocks can change the retained file. */
  metadata(): ViatomOxy2PpgRecordHeader;
  bytes(): Uint8Array;
  /** Advance one exclusive finite cursor by1..4096 words,default256. EOF returns an empty done block. */
  readBlock(words?: number): ViatomOxy2PpgRecordBlock;
  close(): void;
}
export function oxy2PpgRecordPolicy(o: ViatomOxy2PpgRecordOptions) {
  if (!o || o.profile !== "oxy2-sdk139-ppg138") throw new ViatomError("input");
  return {
    ...o,
    expectedVersion: viatomBound(o.expectedVersion, 0, 255),
    expectedType: viatomBound(o.expectedType, 0, 255),
    maxBytes: viatomBound(o.maxBytes ?? 4194304, 138, 67108864),
    maxWords: viatomBound(o.maxWords ?? 2000000, 0, 8000000),
  };
}
/** Selected SDK1.3.9 OxyII PpgFile/doae.dofn layout. Strict complete-word reader;no SDK backend.
 * Version3 uses accuracy masks for1/2/3/4-byte words;other explicitly selected versions use u16.
 * No interpolation,channel naming,baseline subtraction,calibration,checksum or time conversion is invented. */
export function openViatomOxy2PpgRecording(
  input: Uint8Array,
  options: ViatomOxy2PpgRecordOptions,
): ViatomOxy2PpgRecording {
  const p = oxy2PpgRecordPolicy(options);
  if (!(input instanceof Uint8Array)) throw new ViatomError("input");
  if (input.length < 138) throw new ViatomError("format");
  if (input.length > p.maxBytes) throw new ViatomError("capacity");
  if (input[0] !== p.expectedVersion || input[1] !== p.expectedType)
    throw new ViatomError("format");
  const wordBytes = viatomNativeWordWidth(input),
    words = (input.length - 138) / wordBytes;
  if (!Number.isInteger(words)) throw new ViatomError("format");
  if (words > p.maxWords) throw new ViatomError("capacity");
  const raw = viatomBytes(input, 138, p.maxBytes),
    config = decodeViatomNativeWordConfig(raw),
    metadata: ViatomOxy2PpgRecordHeader = {
      profile: p.profile,
      version: raw[0],
      fileType: raw[1],
      bytes: raw.length,
      words,
      header: raw.slice(0, 138),
      config,
      timeRawSeconds: new DataView(raw.buffer).getUint32(12, true),
      clockBasis: "native-seconds-unresolved",
      sampleRateHz: null,
      durationSeconds: null,
      integrity: "unverified",
    };
  let position = 0,
    closed = false;
  const check = () => {
    if (closed) throw new ViatomError("closed");
  };
  return {
    get closed() {
      return closed;
    },
    metadata() {
      check();
      return structuredClone(metadata);
    },
    bytes() {
      check();
      return raw.slice();
    },
    close() {
      closed = true;
    },
    readBlock(requested = 256) {
      check();
      const n = viatomBound(requested, 1, 4096),
        start = position,
        count = Math.min(n, words - position);
      position += count;
      return {
        start,
        count,
        done: position === words,
        ppg: readViatomNativeWords(
          raw.slice(138 + start * wordBytes, 138 + position * wordBytes),
          wordBytes,
          start,
        ),
      };
    },
  };
}
