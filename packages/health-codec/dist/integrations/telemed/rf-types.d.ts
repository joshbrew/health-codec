import type { TelemedChannelInput, TelemedChannelSource } from "./channel-types.js";
export type TelemedRfFormat = "RF0001" | "RF0002" | "RF0003" | "RF0004" | "untagged-rf";
export type TelemedRfTimestampUnit = "unresolved" | "samples" | "microseconds" | "native-ticks";
/** Native fixed words,with storage scales preserved rather than transformed into guessed physical values. */
export interface TelemedRfNativeHeader {
    /** Tagged only:requested recording count.0 can mean unknown;not an EOF count or an observed total. */ readonly number_of_frames?: number;
    /** Tagged only:checked native per-record metadata bytes,excluding the six-byte file tag. */ readonly header_size?: number;
    /** Tagged only:checked native payload bytes,including both planes for selected source4 I/Q. */ readonly frame_size?: number;
    /** Tagged only:unmodified source selector.4 selects planar I/Q in RF0002/3/4;RF0001 remains single-plane. */ readonly source_ID?: number;
    /** Native transmit frequency,Hz. */ readonly tx_frequency: number;
    /** Native AvgFPS word,hundredths of Hz;retained even if0/unavailable. */ readonly frame_rate_x100: number;
    readonly Length_of_RF_row: number;
    readonly Number_of_RF_rows: number;
    /** Native reported digitizing interval,ns.0/unavailable stays native. */ readonly Sampling_period_ns: number;
    /** Native16/32 descriptor word;stored components remain signed16 per the selected writer. */ readonly sample_size: 16 | 32;
    /** Native RF-window value,not auto-projected to x/y or converted into an index/physical depth. */ readonly start_depth: number;
}
export interface TelemedRfFrameHeader {
    readonly format: TelemedRfFormat;
    readonly native: TelemedRfNativeHeader;
    readonly headerBytes: number;
    readonly payloadBytes: number;
    readonly planes: 1 | 2;
    /** Native row-major triples:x,y,angle. No mirror correction,rotation or depth projection. */ readonly beamGeometryWords: Int32Array;
    /** RF0003/4 only:exact unsigned32 source words including0/repeats/reversals/wrap. */ readonly rowTimestamps: Uint32Array | undefined;
    /** Unresolved by default. A host label does not change values or infer an epoch/rollover. */ readonly rowTimestampUnit: TelemedRfTimestampUnit | undefined;
    readonly rowTimestampUnitSource: "unresolved" | "caller" | undefined;
    /** Owned native per-record header,including geometry/timestamp words but not file magic. */ readonly raw: Uint8Array;
}
export interface TelemedRfFileHeader {
    readonly format: TelemedRfFormat;
    readonly fileBytes: number;
    readonly prefixBytes: 0 | 6;
    readonly rawPrefix: Uint8Array;
    /** One initial header only;subsequent frame metadata may change. Null for an empty selected file. */ readonly firstFrame: TelemedRfFrameHeader | null;
}
interface TelemedRfFrameBase {
    readonly index: number;
    readonly offset: number;
    readonly header: TelemedRfFrameHeader;
    readonly order: "plane-row-sample";
    readonly unit: "native-digital-counts";
    /** Source storage order;I plane thenQ plane when two planes are present. No interleaving/conjugation/normalization. */ readonly samples: Int16Array;
    /** Complete owned record,metadata followed by payload;views share this buffer on little-endian hosts. */ readonly raw: Uint8Array;
    readonly payload: Uint8Array;
}
export type TelemedRfFrame = TelemedRfFrameBase & ({
    readonly kind: "rf";
    readonly shape: readonly [1, number, number];
} | {
    readonly kind: "iq";
    readonly shape: readonly [2, number, number];
    readonly i: Int16Array;
    readonly q: Int16Array;
});
export interface TelemedRfReading {
    readonly header: TelemedRfFileHeader;
    readonly frame: TelemedRfFrame | null;
    readonly done: boolean;
}
export interface TelemedRfOptions {
    /** Defaultauto recognizes tagged RF0001..4 only. Untagged native RF requires explicit selection;no fallback guessing. */ readonly format?: "auto" | TelemedRfFormat;
    /** Defaultunresolved;host-established label only,without conversion or sample-period multiplication. */ readonly rowTimestampUnit?: TelemedRfTimestampUnit;
    /** Default8GiB,max1TiB. */ readonly maxFileBytes?: number;
    /** Payload only:default128MiB,max256MiB. Metadata has its own bound. */ readonly maxFrameBytes?: number;
    /** Per-record metadata default16MiB,max64MiB. */ readonly maxHeaderBytes?: number;
    /** Max actual visited frame index/count,default1000000,max10000000;requested header count is advisory. */ readonly maxFrames?: number;
    /** Per whole open/read/seek/positional-scan operation:default15s,max300s. */ readonly timeoutMs?: number;
    /** Cleanup confirmation:default2s,max30s. */ readonly closeTimeoutMs?: number;
    readonly signal?: AbortSignal;
}
export interface TelemedRfDeviceOptions<Input, P extends TelemedChannelInput> extends Omit<TelemedRfOptions, "signal"> {
    readonly open: (input: Input, signal: AbortSignal) => {
        readonly input: P;
        readonly close?: () => unknown | Promise<unknown>;
    } | Promise<{
        readonly input: P;
        readonly close?: () => unknown | Promise<unknown>;
    }>;
}
export interface TelemedRfRecording<P extends TelemedChannelInput = TelemedChannelInput> {
    readonly header: TelemedRfFileHeader;
    readonly closed: boolean;
    readonly api: {
        source(): TelemedChannelSource<P>;
        prefixBytes(): Uint8Array;
        readonly lastCloseResult: {
            readonly forced: boolean;
        } | undefined;
    };
    /** One complete next record,using its own current layout. End means exact byte EOF,not requested record count. */ read(): Promise<TelemedRfReading>;
    /** Header-only scan from file start,then one frame;does not change sequential cursor. Linear cost,no hidden index cache. */ readFrame(index: number): Promise<TelemedRfFrame>;
    /** Header-only scan from file start to index. Index0 rewinds without I/O;EOF index allowed. No payload prefetch. */ seek(index: number): Promise<void>;
    stats(): Readonly<{
        nextFrame: number;
        nextOffset: number;
        framesRead: number;
        headersRead: number;
        payloadBytesRead: number;
        cachedFrames: 0;
        cachedIndexEntries: 0;
        closed: boolean;
    }>;
    close(): Promise<{
        readonly forced: boolean;
    }>;
}
export {};
