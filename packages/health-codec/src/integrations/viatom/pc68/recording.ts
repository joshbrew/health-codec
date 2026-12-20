import { createViatomBytePairCursor } from "../byte-pair-cursor.js";
import { createSource, type SourceIdentity } from "../../../core/index.js";
import { ViatomError } from "../types.js";
import { viatomBound, viatomBytes } from "../codec.js";
export interface ViatomPc68RecordingProfile {
  readonly profile: "pc68-sdk139-byte-pairs";
  readonly source: SourceIdentity;
  readonly records: number;
  readonly requestedIndex: number | null;
  readonly association: "caller-selected-index-or-file";
  readonly clockBasis: "record-index";
  readonly cadence: "not-established";
  readonly validity: "not-specified";
}
export interface ViatomPc68RecordingBlock {
  readonly source: SourceIdentity;
  readonly start: number;
  readonly count: number;
  readonly done: boolean;
  readonly oxygenSaturation: Uint8Array;
  readonly pulseRate: Uint8Array;
  readonly raw: Uint8Array;
}
export interface ViatomPc68Recording {
  readonly closed: boolean;
  profile(): ViatomPc68RecordingProfile;
  readBlock(records?: number): ViatomPc68RecordingBlock;
  bytes(): Uint8Array;
  close(): void;
}
/** Reviewed stored payload is interleaved unsigned SpO2/pulse byte pairs. No header sniffing,guessed cadence or UTC. */
export function openViatomPc68Recording(
  input: Uint8Array,
  options: {
    readonly source: SourceIdentity;
    readonly requestedIndex?: number;
    readonly maxBytes?: number;
  },
): ViatomPc68Recording {
  if (!options) throw new ViatomError("input");
  const max = viatomBound(options.maxBytes ?? 4194304, 1, 67108864),
    body = viatomBytes(input, 0, max),
    source = createSource({ ...options.source }),
    selectedIndex =
      options.requestedIndex === undefined
        ? null
        : viatomBound(options.requestedIndex, 0, 65534);
  if (body.length % 2) throw new ViatomError("format");
  let bytes: Uint8Array | undefined = body;
  const cursor = createViatomBytePairCursor(body);
  const count = body.length / 2;
  const check = () => {
    if (!bytes) throw new ViatomError("closed");
  };
  return {
    get closed() {
      return !bytes;
    },
    profile() {
      check();
      return {
        profile: "pc68-sdk139-byte-pairs",
        source,
        records: count,
        requestedIndex: selectedIndex,
        association: "caller-selected-index-or-file",
        clockBasis: "record-index",
        cadence: "not-established",
        validity: "not-specified",
      };
    },
    readBlock(records = 512) {
      check();
      return { source, ...cursor.read(records) };
    },
    bytes() {
      check();
      return bytes!.slice();
    },
    close() {
      cursor.close();
      bytes = undefined;
    },
  };
}
