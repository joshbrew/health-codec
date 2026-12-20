import type { BinaryFileSource } from "../../files/binary.js";
import type { HealthEventBatch } from "../../api/types.js";
export declare class WfdbError extends Error {
    readonly code: "input" | "format" | "bounds" | "unsupported" | "truncated" | "missing" | "ambiguous" | "seek" | "checksum" | "busy" | "closed" | "aborted" | "timeout" | "exists" | "io";
    constructor(code: "input" | "format" | "bounds" | "unsupported" | "truncated" | "missing" | "ambiguous" | "seek" | "checksum" | "busy" | "closed" | "aborted" | "timeout" | "exists" | "io");
}
export type WfdbFormat = 0 | 8 | 16 | 24 | 32 | 61 | 80 | 160 | 212 | 310 | 311 | 508 | 516 | 524;
export interface WfdbSignal {
    readonly index: number;
    readonly fileName: string;
    readonly format: number;
    readonly samplesPerFrame: number;
    readonly skewSamples: number;
    /** Native +offset: bytes for packed formats; per-channel samples for FLAC508/516/524. */ readonly byteOffset: bigint;
    /** Native ADC counts per physical unit; null or zero means uncalibrated. */ readonly gain: number | null;
    readonly gainText?: string;
    readonly baseline: number;
    readonly baselineExplicit: boolean;
    /** Native header units; omitted is left absent. The conventional WFDB default is exposed separately. */ readonly unit?: string;
    readonly conventionalUnit: "mV";
    readonly adcResolution: number;
    readonly adcZero: number;
    readonly initialValue: number;
    readonly checksum: number | null;
    readonly blockSize: number;
    readonly description?: string;
    readonly rawLine: string;
}
export interface WfdbSegment {
    readonly index: number;
    readonly recordName: string;
    readonly frames: bigint;
    readonly gap: boolean;
    readonly layout: boolean;
    readonly rawLine: string;
}
export interface WfdbHeader {
    readonly recordName: string;
    readonly signalCount: number;
    readonly segmentCount: number | null;
    /** Frames/second, not every channel's native sample rate. */ readonly frameRateHz: number;
    readonly frameRateText: string;
    readonly frameRateDefaulted: boolean;
    readonly counterFrequencyHz: number;
    readonly counterFrequencyText?: string;
    readonly baseCounter: number;
    readonly baseCounterText?: string;
    /** null means unknown (zero/omitted in the native record line). */ readonly frames: bigint | null;
    /** Local calendar strings, no timezone or UTC conversion. */ readonly baseTime?: string;
    readonly baseDate?: string;
    readonly signals: readonly WfdbSignal[];
    readonly segments: readonly WfdbSegment[];
    readonly comments: readonly {
        readonly line: number;
        readonly text: string;
        readonly info: boolean;
    }[];
    /** Extra native specification lines are retained rather than interpreted as channels/segments. */ readonly extraLines: readonly string[];
    readonly raw: Uint8Array;
    readonly text: string;
}
export interface WfdbLimits {
    readonly maxHeaderBytes?: number;
    readonly maxLineBytes?: number;
    readonly maxSignals?: number;
    readonly maxSegments?: number;
    /** Default 8 MiB total encoded input + owned digital/mask outputs per request, hard maximum 64 MiB. */ readonly maxReadBytes?: number;
    /** Default 16 MiB format-8 replay before a requested range; maximum 256 MiB. Sequential reads reuse one rolling state. */ readonly maxReplayBytes?: number;
    /** Default 32 GiB, hard maximum 1 TiB per explicit source. */ readonly maxFileBytes?: number;
    /** Initialization/whole read deadline; default30s, maximum120s. */ readonly timeoutMs?: number;
    readonly signal?: AbortSignal;
}
/** Every logical filename is explicitly mapped. Header filenames never grant filesystem/network access. */
export interface WfdbInput {
    readonly header: Uint8Array | Blob | BinaryFileSource;
    readonly files?: Readonly<Record<string, Uint8Array | Blob | BinaryFileSource>>;
    /** Exact child record names only; child headers must be ordinary records. Repeated segment names reuse one opened child. */
    readonly segments?: Readonly<Record<string, WfdbInput>>;
    /** Explicit optional decoder,inherited by child records unless overridden. No implicit backend. */ readonly flac?: WfdbFlacDecoder;
    /** Required when length is unknown; checked against a declared nonzero length. No packed-file padding is mistaken for samples. */ readonly frames?: bigint;
}
export interface WfdbManifest {
    readonly header: WfdbHeader;
    readonly frames: bigint;
    readonly layout: "single" | "fixed" | "variable";
    readonly segments: readonly {
        readonly segment: WfdbSegment;
        readonly header?: WfdbHeader;
    }[];
    readonly maxReadBytes: number;
}
export interface WfdbChannelBlock {
    readonly signal: WfdbSignal;
    /** Exact source counts, including native missing sentinels; never a resampled matrix. */ readonly digital: Int32Array;
    /** 1 for usable native values,0 for the format's missing sentinel or a null signal. */ readonly valid: Uint8Array;
    readonly sampleRateHz: number;
    readonly startSample: bigint;
    /** Samples are in stored order; positive header skew is retained and has NOT been removed. */ readonly alignment: "stored";
}
export interface WfdbWaveformPart {
    readonly kind: "signals";
    readonly recordName: string;
    readonly segmentIndex: number | null;
    readonly startFrame: bigint;
    readonly localStartFrame: bigint;
    readonly frameCount: number;
    readonly header: WfdbHeader;
    readonly channels: readonly WfdbChannelBlock[];
    /** FLAC ranges retain native STREAMINFO and source sample coordinates. Raw compressed bytes remain in the explicitly bound source; no false byte-to-sample mapping. */
    readonly compressed?: readonly WfdbFlacRange[];
    /** Per uncompressed group, exact encoded range including boundary packing bytes; sampleOffset identifies the requested first packed sample. */
    readonly raw: readonly {
        readonly fileName: string;
        readonly offset: number;
        readonly sampleOffset: number;
        readonly bytes: Uint8Array;
    }[];
}
export interface WfdbGapPart {
    readonly kind: "gap";
    readonly segmentIndex: number;
    readonly startFrame: bigint;
    readonly frameCount: number;
    readonly missing: true;
}
export interface WfdbBlock {
    readonly startFrame: bigint;
    readonly frameCount: number;
    readonly parts: readonly (WfdbWaveformPart | WfdbGapPart)[];
}
export interface WfdbRead {
    readonly startFrame?: bigint;
    readonly frameCount: number;
    readonly signal?: AbortSignal;
}
export interface WfdbRecording {
    readonly manifest: WfdbManifest;
    readonly closed: boolean;
    readSignals(request: WfdbRead): Promise<WfdbBlock>;
    /** Independent demand-driven full stored-count checksum pass. Never claims success from a partial/range read. */
    verifyChecksums(signal?: AbortSignal): Promise<readonly WfdbChecksum[]>;
    close(): Promise<void>;
}
export interface WfdbChecksum {
    readonly recordName: string;
    readonly signalIndex: number;
    readonly expected: number | null;
    readonly actual: number;
    readonly status: "match" | "mismatch" | "absent" | "not-applicable" | "length-unspecified";
}
export interface WfdbPhysical {
    readonly values: Float64Array;
    readonly unit: string | null;
    readonly conventionalUnit: "mV";
    readonly calibrated: boolean;
    readonly gain: number | null;
    readonly baseline: number;
    readonly rule: "(digital-baseline)/gain";
}
export interface WfdbAnnotation {
    readonly kind: "annotation";
    readonly sample: bigint;
    readonly code: number;
    readonly subtype: number;
    readonly channel: number;
    readonly num: number;
    /** Exact AUX bytes (padding excluded). Multiple AUX fields remain separate; no executable link/markup handling. */
    readonly auxiliary: readonly {
        readonly bytes: Uint8Array;
        readonly latin1: string;
        readonly padding?: number;
    }[];
    readonly modifiers: readonly ({
        readonly kind: "skip";
        readonly delta: bigint;
    } | {
        readonly kind: "num" | "subtype" | "channel";
        readonly value: number;
    })[];
    /** A source NOTE time-resolution declaration is exposed but does not rescale sample indices. */
    readonly declaredTimeResolutionHz?: number;
    readonly raw: Uint8Array;
    readonly offset: number;
}
export interface WfdbAnnotationEnd {
    readonly kind: "end";
    readonly complete: true;
    readonly offset: number;
    readonly raw: Uint8Array;
    readonly trailingPaddingBytes: number;
}
export interface WfdbAnnotationOptions {
    readonly maxFileBytes?: number;
    readonly maxAnnotations?: number;
    readonly maxAnnotationBytes?: number;
    readonly signal?: AbortSignal;
}
/** FLAC STREAMINFO, preserved independently of the authoritative WFDB header clock. */
export interface WfdbFlacInfo {
    readonly channels: number;
    readonly bitsPerSample: number;
    readonly sampleRateHz: number;
    /** null means STREAMINFO did not declare a length. */ readonly samples: bigint | null;
    readonly minBlockSize: number;
    readonly maxBlockSize: number;
    readonly md5: Uint8Array;
    /** Signature, metadata header and all34 STREAMINFO bytes. */ readonly raw: Uint8Array;
}
export interface WfdbFlacRange {
    readonly fileName: string;
    readonly format: 508 | 516 | 524;
    readonly info: WfdbFlacInfo;
    /** Absolute per-channel FLAC sample coordinate,including native +offset. */ readonly startSample: bigint;
    readonly sampleCount: number;
    /** No whole-stream MD5 claim for a range read. WFDB checksums remain separately available. */ readonly integrity: "decoder-validated-range";
}
/** Host-selected backend must validate frame/header CRCs,fail closed on corruption,and honor bounded reads/cancellation. No normalized audio floats,zero-fill recovery,or sample-rate conversion. */
export interface WfdbFlacDecoder {
    open(request: {
        readonly fileName: string;
        readonly source: BinaryFileSource;
        readonly info: WfdbFlacInfo;
        readonly signal: AbortSignal;
        readonly maxReadBytes: number;
    }): Promise<WfdbFlacStream>;
}
export interface WfdbFlacStream {
    /** Owned exact signed ADC counts in FLAC time-major/channel-interleaved order. Must return exactly sampleCount*channels scalars. */
    read(startSample: bigint, sampleCount: number, signal: AbortSignal): Promise<Int32Array>;
    /** Record-owned; called on close,timeout,abort or failed initialization. Must release resources promptly. */
    close(): Promise<void>;
}
export type WfdbAhaFormat = "aha-distribution" | "aha-wfdb";
export type WfdbAhaAnnotation = {
    readonly kind: "aha-annotation";
    readonly code: number;
    readonly symbol: string;
    /** Standard source mapping only;unknown ASCII codes stay unmapped. Never overrides the native WFDB code byte. */ readonly mappedWfdbCode: number | null;
    readonly serial: number;
    readonly unused: number;
    readonly offset: number;
    readonly raw: Uint8Array;
} & ({
    readonly format: "aha-distribution";
    readonly time: bigint;
    readonly timeUnit: "milliseconds";
    /** Distribution-tape reserved bytes,not interpreted as subtype/channel/notes. */ readonly reserved: Uint8Array;
} | {
    readonly format: "aha-wfdb";
    readonly time: bigint;
    readonly timeUnit: "sample-intervals";
    readonly subtype: number;
    /** Byte9 is a native annotation code,NOT a channel index. */ readonly nativeWfdbCode: number;
    /** Six exact bytes including NUL padding;not silently trimmed. */ readonly auxiliary: Uint8Array;
});
/** Structured compact annotations. Parsed annotations are accepted structurally; raw/modifiers are informational and are re-encoded from the semantic fields. Use copyWfdbAnnotations for byte-exact preservation. */
export interface WfdbAnnotationWrite {
    readonly sample: bigint;
    /** Native code0..58,including unknown/custom codes. Code0 is encoded without emitting a false EOF. */
    readonly code: number;
    /** Signed8-bit,defaults to0 independently on each input. */ readonly subtype?: number;
    /** Unsigned8-bit,defaults to0 independently on each input. */ readonly channel?: number;
    /** Signed8-bit,defaults to0 independently on each input. */ readonly num?: number;
    /** Each native AUX field has at most255 bytes. Order,zero-length fields and explicit odd-length padding survive. No text/charset conversion. */
    readonly auxiliary?: readonly {
        readonly bytes: Uint8Array;
        readonly padding?: number;
    }[];
}
/** No implicit conversion between AHA milliseconds and sample intervals. Parsed AHA records satisfy this input directly. */
export type WfdbAhaAnnotationWrite = {
    readonly code: number;
    /** Defaults to1-based sequence modulo65536. Explicit source serials,including0,are retained. */ readonly serial?: number;
    /** Default0;255 is reserved for EOF and cannot be a record's first byte. */ readonly unused?: number;
} & ({
    readonly format: "aha-distribution";
    readonly time: bigint;
    readonly timeUnit: "milliseconds";
    /** Exactly8 bytes when supplied;otherwise zeroed. */ readonly reserved?: Uint8Array;
} | {
    readonly format: "aha-wfdb";
    readonly time: bigint;
    readonly timeUnit: "sample-intervals";
    readonly subtype?: number;
    /** Required native annotation code byte. Never inferred from the lossy AHA symbol mapping. */ readonly nativeWfdbCode: number;
    /** Up to6 exact bytes,zero padded;oversize data fails instead of truncating. */ readonly auxiliary?: Uint8Array;
});
export type WfdbAnnotationFormat = "wfdb" | WfdbAhaFormat;
/** Shared consumer-driven stream bounds. Exhaustion establishes completion;early stop or an error leaves a partial stream. */
export interface WfdbAnnotationExportOptions extends WfdbAnnotationOptions {
    /** Maximum owned output chunk,default64KiB,range16bytes..1MiB. A record may span chunks. */ readonly chunkBytes?: number;
}
export type WfdbAnnotationSource<T> = Iterable<T> | AsyncIterable<T>;
/** External codec records only;normal application reads use HealthEventBatch. */
export type WfdbNativeAnnotationRecord = WfdbAnnotation | WfdbAhaAnnotation | WfdbAnnotationEnd;
export interface WfdbAnnotationReaderOptions extends WfdbAnnotationOptions {
    /** Source file encoding,not a separate internal schema. */ readonly format: WfdbAnnotationFormat;
    /** Stable source/annotator clock scope;not an inferred UTC/patient identity. */ readonly clockId: string;
    /** Explicit annotation ticks/second. A conflicting source declaration fails instead of silently overriding it. */ readonly sampleRateHz?: number;
    /** Batch-memory budget,default8MiB,hard maximum64MiB. */ readonly maxReadBytes?: number;
    /** Per-read deadline,default30s,hard maximum120s. */ readonly timeoutMs?: number;
}
export interface WfdbAnnotationReader {
    readonly closed: boolean;
    read(request?: {
        readonly limit?: number;
        readonly signal?: AbortSignal;
    }): Promise<HealthEventBatch<WfdbNativeAnnotationRecord>>;
    close(): Promise<void>;
}
