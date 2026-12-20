import type { SourceIdentity } from "../../core/index.js";
import type { LslDescriptor, LslFloat32Batch } from "../../bridges/types.js";
import type { LslProfileConnection } from "../../bridges/lsl-profile.js";
export type BrainAccessOutputMode = "normal" | "test_signal";
export type BrainAccessMode<C> = "outputMode" extends keyof C ? Extract<C["outputMode"], BrainAccessOutputMode> | (undefined extends C["outputMode"] ? "normal" : never) : "normal";
export interface BrainAccessConfig {
    readonly uid: string;
    /** Exact observed publisher source_id. Mobile uses a random app-lifetime ID, not a headset serial/MAC. */
    readonly sourceId: string;
    /** All active EEG labels, in native order. Contact companions pair by position, including repeated labels. */
    readonly eeg: readonly string[];
    readonly accelerometer?: boolean;
    readonly gyroscope?: boolean;
    /** Default normal. A diagnostic/test-signal outlet is rejected unless explicitly selected. */
    readonly outputMode?: BrainAccessOutputMode;
    /** Optional exact rate pin; this documented mobile profile accepts only250/500Hz. */
    readonly sampleRateHz?: 250 | 500;
}
export interface BrainAccessLslConnection extends LslProfileConnection {
}
export interface BrainAccessDeviceOptions<Input, C extends BrainAccessLslConnection> {
    readonly connect: (input: Input, signal: AbortSignal) => C | Promise<C>;
    readonly emptyPollMs?: number;
    readonly maxEmptyPollMs?: number;
    /** Default4096/max65536 per pull. */ readonly maxSamples?: number;
    /** Default262144/max1048576 native values. */ readonly maxValues?: number;
    /** Retained input buffers and owned output each bounded;default8MiB/max64MiB. */ readonly maxRetainedBytes?: number;
}
export declare class BrainAccessError extends Error {
    readonly code: "input" | "metadata" | "ownership" | "format" | "capacity" | "sequence";
    constructor(code: "input" | "metadata" | "ownership" | "format" | "capacity" | "sequence");
}
export interface BrainAccessChannelMetadata {
    readonly key: string;
    readonly label: string;
    readonly index: number;
    readonly unit: "microvolt" | "m/s^2" | "deg/s" | "value";
    readonly type: "EEG" | "Accel" | "Gyroscope" | "contact";
}
export interface BrainAccessMetadata<Mode extends BrainAccessOutputMode = BrainAccessOutputMode> {
    readonly profile: "brainaccess-mobile-1.0-kotlin-2.2";
    readonly manufacturer: "Neurotechnology";
    readonly outputMode: Mode;
    readonly sampleRateHz: 250 | 500;
    readonly descriptor: Readonly<LslDescriptor>;
    readonly channels: readonly BrainAccessChannelMetadata[];
    readonly eegCount: number;
    readonly contactStart: number;
    readonly accelerometerStart?: number;
    readonly gyroscopeStart?: number;
    /** SDK pushes whole chunks with implicit LSL push time. No device/host EegChunk timestamps or gap-fill flag travel on this outlet. */
    readonly clock: "publisher-push-time-no-utc";
    readonly contactSemantics: "chunk-state-repeated-per-sample";
    readonly gapFill: "not-advertised";
}
export interface BrainAccessReading<Mode extends BrainAccessOutputMode = BrainAccessOutputMode> {
    readonly batch: LslFloat32Batch;
    readonly brainaccess: BrainAccessMetadata<Mode>;
}
export interface BrainAccessEeg<Mode extends BrainAccessOutputMode = BrainAccessOutputMode> {
    readonly outputMode: Mode;
    readonly source: Readonly<SourceIdentity>;
    readonly streamId: string;
    readonly sequence: number;
    readonly sampleRateHz: 250 | 500;
    readonly clockId: string;
    readonly timestamps: Float64Array;
    readonly channels: readonly {
        readonly key: string;
        readonly label: string;
        readonly unit: "microvolt";
        readonly values: Float32Array;
        /** Native float32 contact0/1 per sample, held for a source chunk;not impedance or an inferred quality score. */
        readonly contact: Float32Array;
    }[];
    readonly brainaccess: BrainAccessMetadata<Mode>;
}
export interface BrainAccessMotion<K extends "accelerometer" | "gyroscope"> {
    readonly kind: K;
    readonly unit: K extends "accelerometer" ? "m/s^2" : "deg/s";
    readonly x: Float32Array;
    readonly y: Float32Array;
    readonly z: Float32Array;
    readonly source: Readonly<SourceIdentity>;
    readonly streamId: string;
    readonly sequence: number;
    readonly sampleRateHz: 250 | 500;
    readonly clockId: string;
    readonly timestamps: Float64Array;
}
