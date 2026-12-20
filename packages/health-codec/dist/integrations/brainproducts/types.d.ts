import type { SourceIdentity } from "../../core/index.js";
export declare class RdaError extends Error {
    readonly code: "input" | "format" | "unsupported" | "capacity" | "closed" | "busy" | "aborted" | "deadline" | "ownership" | "transport";
    constructor(code: "input" | "format" | "unsupported" | "capacity" | "closed" | "busy" | "aborted" | "deadline" | "ownership" | "transport");
}
export type RdaFormat = "float32" | "int16";
interface RdaDecoderLimits {
    /** Inclusive complete message limit, including the 24-byte envelope. Default 8MiB; maximum 16MiB. */
    readonly maxMessageBytes?: number;
    /** Default 256; maximum 1024. */ readonly maxChannels?: number;
    /** Points per channel/block; default 65536, maximum 1048576. */ readonly maxPoints?: number;
    /** Aggregate points × channels; default 1048576, maximum 4194304. */ readonly maxSampleValues?: number;
    /** Default 4096; maximum 65536. */ readonly maxMarkers?: number;
    /** Per label or marker text, excluding NUL; default 4096, maximum 65536 bytes. */ readonly maxStringBytes?: number;
    /** Default 4096; maximum 65536 feed calls contributing to one incomplete message. */ readonly maxFragments?: number;
    /** Per feed call; default 256, maximum 4096. Returning false from emit yields earlier. */ readonly maxRecordsPerFeed?: number;
    /** The pinned vendor client does not specify a character set. Default ascii decodes only 7-bit text;
     * other bytes remain in raw. Select a verified source encoding explicitly. Invalid UTF-8 stays undecoded. */
    readonly textEncoding?: "ascii" | "utf-8" | "windows-1252";
}
/** Explicit source wire format. Default float32 (port51244); int16 selects Data16/port51234.
 * A data message of the other format is rejected; no inference, mixed-format stream or fallback.
 * An int16 type parameter also requires the runtime format selector. */
export type RdaDecoderOptions<F extends RdaFormat = "float32"> = RdaDecoderLimits & (F extends "int16" ? {
    readonly format: F;
} : {
    readonly format?: F;
});
export interface RdaChannel {
    /** Undefined when bytes cannot be decoded under the selected encoding; original bytes remain in Start.raw. */
    readonly name?: string;
    /** Native Start sensitivity/resolution in µV. Multiplication is opt-in; no unit inference from a label. */
    readonly resolutionMicrovolts: number;
}
export interface RdaMetadata {
    readonly channelCount: number;
    /** Native IEEE754 double, in microseconds per sample; not a receipt/UTC clock. */ readonly samplingIntervalUs: number;
    readonly nominalSampleRateHz: number;
    readonly textEncoding: NonNullable<RdaDecoderOptions["textEncoding"]>;
    readonly channels: readonly RdaChannel[];
}
export interface RdaMarker {
    readonly size: number;
    /** Zero-based position relative to this block. Not a session-wide/acquisition timestamp. */ readonly position: number;
    /** Native duration; may extend beyond the current block. */ readonly points: number;
    /** Signed native channel index; -1 means all channels. */ readonly channel: number;
    readonly type?: string;
    readonly description?: string;
    /** Owned record, including fixed fields, both NULs and any extra vendor bytes. */ readonly raw: Uint8Array;
}
export type RdaContinuity = {
    readonly kind: "first" | "contiguous" | "duplicate" | "backward-or-reset";
} | {
    readonly kind: "gap";
    readonly missingBlocks: number;
};
export interface RdaStart {
    readonly kind: "start";
    readonly nativeType: 1;
    readonly epoch: number;
    readonly metadata: RdaMetadata;
    readonly raw: Uint8Array;
}
interface RdaDataFields {
    readonly kind: "data";
    readonly epoch: number;
    readonly metadata: RdaMetadata;
    readonly blockNumber: number;
    readonly points: number;
    readonly layout: "sample-major";
    readonly scale: "native-resolution-steps";
    readonly markers: readonly RdaMarker[];
    /** Modular uint32 block-counter evidence, not a sample-loss count or clock repair. */ readonly continuity: RdaContinuity;
    readonly raw: Uint8Array;
}
/** Exact source format determines the native type and sample array; both retain native resolution steps. */
export type RdaData<F extends RdaFormat = "float32"> = RdaDataFields & (F extends "int16" ? {
    readonly format: "int16";
    readonly nativeType: 2;
    /** Owned signed16 sample-major values: samples[point*channelCount+channel]. Resolution is not applied. */
    readonly samples: Int16Array;
} : {
    readonly format: "float32";
    readonly nativeType: 4;
    /** Owned native float32 sample-major values. NaN/infinity/signed zero remain; raw preserves original bits. */
    readonly samples: Float32Array;
});
export interface RdaStop {
    readonly kind: "stop";
    readonly nativeType: 3;
    readonly epoch: number;
    readonly raw: Uint8Array;
}
/** Non-waveform/unknown envelopes are retained without guessing their payload schema. */
export interface RdaOpaque {
    readonly kind: "opaque";
    readonly nativeType: number;
    readonly raw: Uint8Array;
}
export type RdaPacket<F extends RdaFormat = "float32"> = RdaStart | RdaData<F> | RdaStop | RdaOpaque;
export interface RdaDiagnostics {
    readonly completedRecords: number;
    readonly pendingBytes: number;
    readonly allocatedBytes: number;
    readonly fragments: number;
    readonly epoch: number;
    readonly active: boolean;
    readonly closed: boolean;
}
export interface RdaDecoder<F extends RdaFormat = "float32"> {
    readonly format: F;
    /** Synchronously copies consumed bytes. Return false from emit to stop at an envelope boundary.
     * Returns consumed input bytes; the caller owns the unconsumed suffix. No retained output queue. */
    feed(bytes: Uint8Array, emit: (packet: RdaPacket<F>) => boolean | void): number;
    /** Rejects an incomplete final envelope, then clears state. A complete Stop is not required for byte EOF. */ finish(): void;
    close(): void;
    stats(): RdaDiagnostics;
    metadata(): RdaMetadata | undefined;
}
export interface RdaReading<F extends RdaFormat = "float32"> {
    readonly source: Readonly<SourceIdentity>;
    readonly packet: RdaPacket<F>;
    readonly receivedTimeMs: number;
    readonly receivedPacketIndex: number;
    readonly clock: "block-relative-no-utc";
}
/** A read-only byte link. RDA never sends commands, changes Recorder settings or stops global recording. */
export interface RdaPort {
    readonly ready: Promise<void>;
    readonly closed: boolean;
    read(): Promise<{
        readonly bytes: Uint8Array;
        readonly receivedTimeMs: number;
    }>;
    close(): Promise<{
        readonly forced: boolean;
    }>;
}
interface RdaLinkOptions {
    readonly source: SourceIdentity;
    /** Fresh, exclusively owned link; the factory must honor the supplied lifetime signal. */
    readonly openPort: (signal: AbortSignal) => RdaPort | Promise<RdaPort>;
    readonly signal?: AbortSignal;
    /** Whole opening/read deadline, never renewed by fragments. Default 15s; maximum 300s. */ readonly timeoutMs?: number;
    /** Bounded native cleanup. Default 2s; maximum 30s. */ readonly closeTimeoutMs?: number;
    /** One returned host read, default 64KiB; maximum 1MiB. */ readonly maxChunkBytes?: number;
}
export type RdaOptions<F extends RdaFormat = "float32"> = RdaDecoderOptions<F> & RdaLinkOptions;
export interface RdaCloseReport {
    readonly forced: boolean;
    readonly portClosed: boolean;
    readonly partialBytes: number;
    readonly nativeAcquisitionStopped: false;
}
export interface RdaConnection<F extends RdaFormat = "float32"> {
    readonly format: F;
    readonly source: Readonly<SourceIdentity>;
    readonly closed: boolean;
    /** One exclusive consumer; no background drain, decoding or per-sample timers. */ read(): Promise<RdaReading<F>>;
    metadata(): RdaMetadata | undefined;
    stats(): RdaDiagnostics;
    close(): Promise<RdaCloseReport>;
}
export {};
