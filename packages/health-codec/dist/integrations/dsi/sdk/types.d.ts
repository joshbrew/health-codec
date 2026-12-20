import type { SourceIdentity } from "../../../core/index.js";
/** Original bounded C string bytes; null is a native NULL pointer, not an empty string. */
export interface DsiSdkText {
    readonly bytes: Uint8Array | null;
    readonly utf8: string | null;
}
export interface DsiSdkChannel {
    /** Native zero-based montage position, not a durable electrode ID. */ readonly channelIndex: number;
    readonly name: DsiSdkText;
    readonly expression: DsiSdkText;
    /** Original bool_t/int32 query results, not inferred from names. */ readonly isReferentialEeg: number;
    readonly isTrigger: number;
}
export interface DsiSdkSource {
    readonly sourceIndex: number;
    readonly name: DsiSdkText;
    readonly isTrigger: number;
    readonly isSensor: number;
    readonly isReferentialEeg: number;
    readonly isFactoryReference: number;
    readonly isCommonModeSignal: number;
    /** Original doubles, including native sentinels/nonfinite values; no scaling is applied. */ readonly gain: number;
    readonly dcOffset: number;
}
export interface DsiSdkMetadata {
    readonly profile: "dsi-c-api-1.13.1-signal";
    readonly source: Readonly<SourceIdentity>;
    readonly serialNumber: number;
    readonly apiVersion: "1.13.1";
    readonly port: DsiSdkText;
    readonly firmware: DsiSdkText;
    readonly info: DsiSdkText;
    readonly montage: DsiSdkText;
    readonly reference: DsiSdkText;
    readonly factoryReference: DsiSdkText;
    /** Original SDK rate,including unknown/nonpositive/nonfinite idle values. Signal publication requires a finite positive rate. */ readonly sampleRateHz: number;
    readonly sensorCount: number;
    readonly filterMode: number;
    readonly acquisitionMode: number;
    readonly impedanceDriverMode: number;
    readonly analogResetMode: number;
    readonly channels: readonly DsiSdkChannel[];
    readonly sources: readonly DsiSdkSource[];
    /** Packet callback seconds, with no verified epoch, UTC conversion, or per-sample reconstruction. */ readonly clock: "sdk-callback-packet-seconds-origin-unverified";
}
export interface DsiSdkChunk {
    readonly source: Readonly<SourceIdentity>;
    /** Increasing host delivery sequence, not a device packet counter. */ readonly sequence: number;
    readonly receivedTimeNs: bigint;
    readonly sampleCount: number;
    /** Sample-major rows: every montage channel, every source, then callback packetTime. SDK GetSignal doubles, not ADC codes. */ readonly samples: Float64Array;
    readonly queue: {
        readonly bufferedSamples: number;
        readonly capacitySamples: number;
        readonly highWaterSamples: number;
        readonly observedCallbacks: bigint;
        readonly overflowed: false;
    };
}
export interface DsiSdkReading extends DsiSdkChunk {
    readonly metadata: Readonly<DsiSdkMetadata>;
    readonly channelRows: readonly Float64Array[];
    readonly sourceRows: readonly Float64Array[];
    readonly packetTimes: Float64Array;
}
export interface DsiSdkLimits {
    /** Default4096/max65536 callbacks per batch. */ readonly maxSamples?: number;
    /** Default262144/max1048576 aggregate values, including packet-time column. */ readonly maxValues?: number;
    /** Input backing and combined interleaved/deinterleaved output each bounded; default8MiB/max64MiB. */ readonly maxRetainedBytes?: number;
}
export interface DsiSdkConnection {
    readonly source: Readonly<SourceIdentity>;
    readonly ready: Promise<{
        readonly metadata: DsiSdkMetadata;
    }>;
    readonly closed: boolean;
    read(): Promise<DsiSdkChunk | null>;
    close(): Promise<unknown>;
}
export interface DsiSdkSelection {
    readonly eeg?: readonly number[];
    readonly emg?: readonly number[];
    readonly ecg?: readonly number[];
    readonly eog?: readonly number[];
}
export interface DsiSdkSourceOptions<C extends DsiSdkConnection> extends DsiSdkLimits {
    readonly source: Readonly<SourceIdentity>;
    readonly connect: (signal: AbortSignal) => C | Promise<C>;
    readonly emptyPollMs?: number;
    readonly maxEmptyPollMs?: number;
}
export interface DsiSdkSignal<M extends keyof DsiSdkSelection = keyof DsiSdkSelection> {
    readonly metric: M;
    readonly source: Readonly<SourceIdentity>;
    readonly sequence: number;
    readonly sampleCount: number;
    readonly sampleRateHz: number;
    readonly packetTimes: Float64Array;
    readonly receivedTimeNs: bigint;
    readonly clock: DsiSdkMetadata["clock"];
    /** GetSignal values are preserved. This C API exposes no per-channel unit getter; no conversion/calibration is inferred. */ readonly unit: "device-native";
    readonly channels: readonly (DsiSdkChannel & {
        readonly values: Float64Array;
    })[];
}
export declare class DsiSdkError extends Error {
    readonly code: "input" | "metadata" | "format" | "capacity" | "ownership" | "sequence";
    constructor(code: "input" | "metadata" | "format" | "capacity" | "ownership" | "sequence");
}
