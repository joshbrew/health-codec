import type { SourceIdentity } from "../../core/index.js";
import type { BinaryFileSource } from "../../files/binary.js";
import type { OwnedFileInput } from "../../files/owned-input.js";

/** Explicit native header pins,not a model/owner lookup. Unknown body formats stay opaque even when the envelope is valid. */
export interface PhilipsPrs1Selector {
  readonly fileVersion?: 2 | 3;
  readonly headerType?: 0 | 1;
  readonly family?: number;
  readonly familyVersion?: number;
  readonly extension?: number;
  readonly sessionId?: number;
}
export interface PhilipsPrs1Options<
  S extends PhilipsPrs1Selector = PhilipsPrs1Selector,
> {
  readonly expected?: S;
  /** Default first-header:version/type/family/familyVersion/extension must agree with the first header.
   * per-chunk admits explicit mixed files;expected pins still apply to every chunk. No joining,repair or deduplication.
   */
  readonly consistency?: "first-header" | "per-chunk";
  /** Default8GiB,hardNumber.MAX_SAFE_INTEGER. In-memory input is checked before its owned snapshot. */
  readonly maxFileBytes?: number;
  /** Default100000,hard1000000;one chunk is read per consumer demand. */
  readonly maxChunks?: number;
  /** Default/hard65535,minimum18;native chunk length is an unsigned16-bit integer. */
  readonly maxChunkBytes?: number;
  /** Default2048,hard4096,minimum16;checked before variable-header reads. */
  readonly maxHeaderBytes?: number;
  /** Default32,hard255 interval descriptors. These are native hints,not decoded physiological channels. */
  readonly maxSignals?: number;
  /** Default128,hard255 V3 normal-header pairs;duplicates remain ordered and explicit. */
  readonly maxHeaderEntries?: number;
  readonly signal?: AbortSignal;
}
export interface PhilipsPrs1HeaderPair {
  readonly code: number;
  readonly size: number;
  readonly raw: Uint8Array;
}
export interface PhilipsPrs1IntervalSignal<
  B extends number | null = number | null,
> {
  readonly index: number;
  readonly kind: number;
  readonly samplesPerInterval: number;
  /** V3 fourth descriptor byte,usually8 in the reference;V2 null. Not an enforced sample-width contract. */
  readonly sampleBitsHint: B;
  readonly raw: Uint8Array;
}
export interface PhilipsPrs1Interval<B extends number | null = number | null> {
  readonly count: number;
  readonly seconds: number;
  /** Count*seconds,not a verified end time or proof every advertised interval is complete. */
  readonly nominalDurationSeconds: number;
  readonly signals: readonly PhilipsPrs1IntervalSignal<B>[];
  readonly trailingByte: number;
}
export interface PhilipsPrs1HeaderBase {
  readonly blockBytes: number;
  readonly headerBytes: number;
  readonly family: number;
  readonly familyVersion: number;
  readonly extension: number;
  /** Unsigned native words. Neither field authenticates the host source or proves timestamp==sessionId. */
  readonly sessionId: number;
  readonly timestampSeconds: number;
  readonly checksum: {
    readonly algorithm: "header-sum8";
    readonly stored: number;
    readonly calculated: number;
    readonly matched: true;
  };
  readonly raw: Uint8Array;
}
export type PhilipsPrs1Header = PhilipsPrs1HeaderBase &
  (
    | {
        readonly fileVersion: 2;
        readonly headerType: 0;
        readonly layout: "normal-v2";
        readonly headerBlock: null;
        readonly duplicateHeaderCodes: readonly [];
        readonly interval: null;
      }
    | {
        readonly fileVersion: 3;
        readonly headerType: 0;
        readonly layout: "normal-v3";
        readonly headerBlock: readonly PhilipsPrs1HeaderPair[];
        readonly duplicateHeaderCodes: readonly number[];
        readonly interval: null;
      }
    | {
        readonly fileVersion: 2;
        readonly headerType: 1;
        readonly layout: "interval-v2";
        readonly headerBlock: null;
        readonly duplicateHeaderCodes: readonly [];
        readonly interval: PhilipsPrs1Interval<null>;
      }
    | {
        readonly fileVersion: 3;
        readonly headerType: 1;
        readonly layout: "interval-v3";
        readonly headerBlock: null;
        readonly duplicateHeaderCodes: readonly [];
        readonly interval: PhilipsPrs1Interval<number>;
      }
  );
/** Literal expected fields are reflected in device/file hints only after each header has passed those exact pins. */
export type PhilipsPrs1HeaderFor<S extends PhilipsPrs1Selector> =
  PhilipsPrs1Header & {
    readonly [K in keyof S & keyof PhilipsPrs1Selector]-?: Exclude<
      S[K],
      undefined
    >;
  };
export type PhilipsPrs1ChecksumAlgorithm<S extends PhilipsPrs1Selector> =
  S extends { readonly fileVersion: 2 }
    ? "crc16-kermit"
    : S extends { readonly fileVersion: 3 }
      ? "crc32-mpeg2-zero-extended-bytes"
      : "crc16-kermit" | "crc32-mpeg2-zero-extended-bytes";
export interface PhilipsPrs1Chunk<
  S extends PhilipsPrs1Selector = PhilipsPrs1Selector,
> {
  readonly kind: "philips-prs1-chunk";
  readonly index: number;
  readonly offset: number;
  readonly endOffset: number;
  readonly header: PhilipsPrs1HeaderFor<S>;
  /** Original undecoded body,excluding CRC. No clinical events,settings,matrix,signedness,units or clock repair are inferred. */
  readonly payload: Uint8Array;
  readonly integrity: {
    readonly algorithm: PhilipsPrs1ChecksumAlgorithm<S>;
    readonly scope: "payload-only";
    readonly stored: number;
    readonly calculated: number;
    readonly matched: true;
    readonly raw: Uint8Array;
  };
  /** Complete original header/body/CRC bytes. Header,body and CRC views use this owned chunk buffer. */
  readonly raw: Uint8Array;
}
export interface PhilipsPrs1Metadata<
  S extends PhilipsPrs1Selector = PhilipsPrs1Selector,
> {
  readonly kind: "philips-prs1-file";
  readonly bytes: number;
  /** Header checksum/pins verified at setup;does not establish payload integrity before read(). */
  readonly firstHeader: PhilipsPrs1HeaderFor<S> | null;
  readonly expected: Readonly<S>;
  readonly consistency: "first-header" | "per-chunk";
  readonly nextOffset: number;
  readonly verifiedChunks: number;
  readonly done: boolean;
}
/** Standalone parser cursor. close only closes this cursor;the caller retains ownership of its passed file/range source. */
export interface PhilipsPrs1File<
  S extends PhilipsPrs1Selector = PhilipsPrs1Selector,
> {
  readonly closed: boolean;
  metadata(): PhilipsPrs1Metadata<S>;
  read(): Promise<PhilipsPrs1Chunk<S> | null>;
  close(): void;
}
export type PhilipsPrs1Input = Uint8Array | Blob | BinaryFileSource;
export interface PhilipsPrs1DeviceOptions<
  Input = undefined,
  S extends PhilipsPrs1Selector = PhilipsPrs1Selector,
> extends Omit<PhilipsPrs1Options<S>, "signal"> {
  readonly source: SourceIdentity;
  /** Host-pinned selected handle. Resolve native close only on acknowledgement;remote setup cannot supply arbitrary paths. */
  readonly open: (
    input: Input,
    signal: AbortSignal,
  ) => OwnedFileInput | Promise<OwnedFileInput>;
  readonly timeoutMs?: number;
  readonly closeTimeoutMs?: number;
}
export interface PhilipsPrs1Reading<
  S extends PhilipsPrs1Selector = PhilipsPrs1Selector,
> {
  readonly source: Readonly<SourceIdentity>;
  readonly chunk: PhilipsPrs1Chunk<S> | null;
  readonly done: boolean;
}
export interface PhilipsPrs1Connection<
  S extends PhilipsPrs1Selector = PhilipsPrs1Selector,
> {
  readonly ready: Promise<void>;
  readonly closed: boolean;
  metadata(): PhilipsPrs1Metadata<S>;
  read(): Promise<PhilipsPrs1Reading<S>>;
  close(): Promise<{ readonly forced: boolean }>;
}
