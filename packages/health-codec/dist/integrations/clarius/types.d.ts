import type { BinaryFileSource } from "../../files/binary.js";
import type { OwnedFileInput } from "../../files/owned-input.js";
/** Host-selected meaning. IDs changed between releases;no semantic inference from the ID word. */
export type ClariusRawKind = "native" | "envelope" | "rf" | "iq" | "channel-rf";
export type ClariusRawInput = Uint8Array | Blob | BinaryFileSource;
/** Five native uint32 LE words;20-byte header. No assumed firmware,probe,clock epoch or calibrated units. */
export interface ClariusRawHeader {
    readonly id: number;
    readonly numFrames: number;
    readonly numScanLines: number;
    readonly numSamplesPerLine: number;
    readonly sampleSizeInBytes: 1 | 2 | 4;
}
export interface ClariusRawOptions<K extends ClariusRawKind = ClariusRawKind> {
    /** Default native:encoding follows sample width,but RF vs per-channel RF remains unasserted. */ readonly kind?: K;
    /** Default8GiB,max1TiB. Checked before header/source snapshots. */ readonly maxFileBytes?: number;
    /** Default64MiB,max256MiB for one frame payload. No recording-sized allocation. */ readonly maxFrameBytes?: number;
    /** Default1000000,maxuint32. */ readonly maxFrames?: number;
    /** Default15s,max300s per setup/read/seek. Idle sessions have no deadline timer. */ readonly timeoutMs?: number;
    /** Default2s,max30s;unsettled owned source close is reported forced. */ readonly closeTimeoutMs?: number;
    readonly signal?: AbortSignal;
}
export type ClariusRawSamples<K extends ClariusRawKind> = K extends "envelope" ? Uint8Array : K extends "rf" | "iq" | "channel-rf" ? Int16Array : Uint8Array | Int16Array;
/** One native frame:8-byte timestamp plus untouched samples. IQ is signed16 I,Q interleaved.
 * Every frame owns raw/header byte snapshots;typed sample views may share that same frame's raw buffer.
 * Source arrays/previous frames cannot corrupt successors. No envelope detection or scan conversion. */
export interface ClariusRawFrame<K extends ClariusRawKind = ClariusRawKind> {
    readonly kind: K;
    readonly header: ClariusRawHeader;
    readonly index: number;
    readonly fileOffset: number;
    /** Native uint64 LE nanoseconds,including full unsigned range. Origin/epoch unspecified. */ readonly timestampNs: bigint;
    readonly encoding: "uint8" | "int16-le" | "int16-pairs-le" | "iq-int16-le";
    /** Explicit line-major,row sample-major,component-fast layout. IQ has2 components,others1. */ readonly shape: readonly [
        number,
        number,
        1 | 2
    ];
    readonly components: readonly ["value"] | readonly ["I", "Q"] | readonly ["component0", "component1"];
    /** Native digital counts;calibration/sampling frequency/geometry live in sidecars,not this header. */ readonly samples: ClariusRawSamples<K>;
    readonly raw: Uint8Array;
    readonly rawHeader: Uint8Array;
}
export interface ClariusRawReading<K extends ClariusRawKind = ClariusRawKind> {
    readonly header: ClariusRawHeader;
    readonly frame: ClariusRawFrame<K> | null;
    readonly done: boolean;
}
export type ClariusRawSource<P extends ClariusRawInput> = P extends BinaryFileSource ? P : BinaryFileSource;
export interface ClariusRawRecording<K extends ClariusRawKind = ClariusRawKind, P extends ClariusRawInput = ClariusRawInput> {
    readonly closed: boolean;
    readonly header: ClariusRawHeader;
    readonly kind: K;
    readonly api: {
        /** Original custom range source retains its concrete native tools. Blob/array input uses the shared byte adapter. */ source(): ClariusRawSource<P>;
        headerBytes(): Uint8Array;
        readonly lastCloseResult: {
            readonly forced: boolean;
        } | undefined;
    };
    /** Demand-driven cursor;one frame per call,then explicit frame:null/done:true. */ read(): Promise<ClariusRawReading<K>>;
    /** Independent positional frame read;does not change the playback cursor. */ readFrame(index: number): Promise<ClariusRawFrame<K>>;
    /** Move cursor without reading/decoding frames;numFrames positions at EOF. */ seek(index: number): Promise<void>;
    stats(): Readonly<{
        nextFrame: number;
        framesRead: number;
        payloadBytesRead: number;
        cachedFrames: 0;
        closed: boolean;
    }>;
    close(): Promise<{
        readonly forced: boolean;
    }>;
}
export interface ClariusRawDeviceOptions<Input, K extends ClariusRawKind = ClariusRawKind, P extends ClariusRawInput = ClariusRawInput> extends Omit<ClariusRawOptions<K>, "signal"> {
    /** Host-owned opener;selected native paths,accounts and close policy remain here,not in parser/generic getter arguments. */
    readonly open: (input: Input, signal: AbortSignal) => OwnedFileInput<P> | Promise<OwnedFileInput<P>>;
}
