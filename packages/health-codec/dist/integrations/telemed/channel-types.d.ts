import type { BinaryFileSource } from "../../files/binary.js";
export type TelemedChannelInput = Uint8Array | Blob | BinaryFileSource;
export type TelemedChannelSource<P> = P extends BinaryFileSource ? P : BinaryFileSource;
/** Exact scalar field names/order in the public CH0001 writer and MATLAB loader. */
export interface TelemedChannelNativeHeader {
    /** 0=custom/no beam-vector tail,1=beam-vector tail present. */ readonly flag: 0 | 1;
    /** Native digitizing interval in ns;zero stays unknown,not inferred. */ readonly sampling_period: number;
    readonly BeamsPerFrame: number;
    readonly SamplesPerChannel: number;
    readonly ChannelsPerBeam: number;
    /** Selected file loader supports signed16 counts only. */ readonly SampleBitCount: 16;
    /** Native payload bytes per recorded frame,not including metadata. */ readonly FrameSize: number;
    /** Native metadata count,including zero if reported. No compound reconstruction is inferred. */ readonly SubFramesNumber: number;
    readonly SubBeamsNumber: number;
    /** Native first-recorded subframe index;not silently reset to0. */ readonly SubFrameIndex: number;
    readonly number_of_frames_to_record: number;
    readonly aperture_size: number;
    /** Complete source words;values are retained without boolean coercion. */ readonly mask_of_active_channels: Int32Array;
    /** Beam-major records of five words:index,xµm,yµm,angleµrad,dummy-channel count. */ readonly apertureRecords: Int32Array;
    /** Channel-major records of four words:index,xµm,yµm,angleµrad. */ readonly channelRecords: Int32Array;
    /** Source pairs,channel-fast,subbeam,beam,subframe. MATLAB labels them start/end indices;
     * C++ writes LowPart/HighPart words. Kept verbatim,without int64 merging or inferred clock/unit conversion. */ readonly pulseIndices: Int32Array;
    /** Only flag1:RF window start index in samples,not a physical depth/clock. */ readonly Start_Depth?: number;
    /** Only flag1:subframe/beam-major triples:xµm,yµm,angleµrad. */ readonly beamRecords?: Int32Array;
}
export interface TelemedChannelHeader {
    readonly format: "CH0001";
    readonly native: TelemedChannelNativeHeader;
    readonly frames: number;
    readonly headerBytes: number;
    readonly frameBytes: number;
    /** Per-frame beam/channel/sample-fast storage. Compound/subbeam metadata is not folded into the axes. */
    readonly shape: readonly [number, number, number];
    /** Complete owned native header including magic,scalar fields and all metadata words. */ readonly raw: Uint8Array;
}
export interface TelemedChannelFrame {
    readonly index: number;
    readonly offset: number;
    readonly header: TelemedChannelHeader;
    readonly kind: "channel-rf";
    readonly unit: "native-digital-counts";
    readonly order: "beam-channel-sample";
    readonly shape: readonly [number, number, number];
    /** Exact sign-extended native16-bit values,no gain/filter/beamforming/calibration. View of raw on LE hosts. */
    readonly samples: Int16Array;
    /** One owned frame payload. No timestamp exists in the selected file frame. */ readonly raw: Uint8Array;
}
export interface TelemedChannelReading {
    readonly header: TelemedChannelHeader;
    readonly frame: TelemedChannelFrame | null;
    readonly done: boolean;
}
export interface TelemedChannelOptions {
    /** Default8GiB,max1TiB;checked before input snapshots. Use Blob/range sources for large files. */ readonly maxFileBytes?: number;
    /** Default128MiB,max256MiB;checked before frame read/allocation. */ readonly maxFrameBytes?: number;
    /** Default16MiB,max64MiB native header bytes;decoded int32 metadata additionally occupies less than this amount. */ readonly maxHeaderBytes?: number;
    /** Default1000000,max10000000. Header count/whole-file size must agree exactly. */ readonly maxFrames?: number;
    /** Whole open/read/seek operation budget:default15s,max300s. */ readonly timeoutMs?: number;
    /** Cleanup confirmation:default2s,max30s;forced receipt if I/O/close stalls. */ readonly closeTimeoutMs?: number;
    readonly signal?: AbortSignal;
}
export interface TelemedChannelDeviceOptions<Input, P extends TelemedChannelInput> extends Omit<TelemedChannelOptions, "signal"> {
    /** Host-pinned selection/owned close. No path/URL/SDK is inferred from setup fields. */
    readonly open: (input: Input, signal: AbortSignal) => {
        readonly input: P;
        readonly close?: () => unknown | Promise<unknown>;
    } | Promise<{
        readonly input: P;
        readonly close?: () => unknown | Promise<unknown>;
    }>;
}
export interface TelemedChannelRecording<P extends TelemedChannelInput = TelemedChannelInput> {
    readonly header: TelemedChannelHeader;
    readonly closed: boolean;
    readonly api: {
        source(): TelemedChannelSource<P>;
        headerBytes(): Uint8Array;
        readonly lastCloseResult: {
            readonly forced: boolean;
        } | undefined;
    };
    /** One next finite frame. Null/done for empty recordings or EOF. No prefetch/history/timer. */ read(): Promise<TelemedChannelReading>;
    /** Positional read does not change the sequential cursor. */ readFrame(index: number): Promise<TelemedChannelFrame>;
    /** Cursor range0..frameCount,including EOF. */ seek(index: number): Promise<void>;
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
