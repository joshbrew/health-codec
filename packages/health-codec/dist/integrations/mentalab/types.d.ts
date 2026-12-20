import type { SourceIdentity } from "../../core/index.js";
import type { LslDescriptor, LslFloat32Batch, LslStringBatch } from "../../bridges/types.js";
import type { LslProfileConnection } from "../../bridges/lsl-profile.js";
export type MentalabMetric = "eeg" | "emg" | "ecg" | "eog";
export type MentalabKind = "exg" | "orientation" | "markers";
interface MentalabSelection {
    /** Exact resolved outlet UID; each outlet gets its own handle and consumer cursor. */
    readonly uid: string;
    /** Publisher device_name, before _ExG/_ORN/_Marker. Not a model or authenticated hardware identity. */
    readonly deviceName: string;
}
export interface MentalabExgConfig extends MentalabSelection {
    readonly kind: "exg";
    /** All active publisher channel names in native order, after the publisher's reversed ADC mask. */
    readonly channelNames: readonly string[];
    readonly sampleRateHz: number;
    /** Explicit zero-based active row assignments. ExG metadata alone does not identify EEG versus EMG/ECG/EOG. At least one selection is required. */
    readonly eeg?: readonly number[];
    readonly emg?: readonly number[];
    readonly ecg?: readonly number[];
    readonly eog?: readonly number[];
}
export interface MentalabOrientationConfig extends MentalabSelection {
    readonly kind: "orientation";
    /** Exact transmitted count:9 motion axes, or13 including quaternion w,x,y,z. XML advertises all13 in both cases. */
    readonly channelCount: 9 | 13;
}
export interface MentalabMarkersConfig extends MentalabSelection {
    readonly kind: "markers";
}
export type MentalabConfig = MentalabExgConfig | MentalabOrientationConfig | MentalabMarkersConfig;
export interface MentalabLslConnection extends LslProfileConnection {
}
export interface MentalabDeviceOptions<Input, C extends MentalabLslConnection> {
    /** Explicit newly owned inlet/gateway; no automatic publisher install, connection, pairing or cross-stream fusion. */
    readonly connect: (input: Input, signal: AbortSignal) => C | Promise<C>;
    readonly emptyPollMs?: number;
    readonly maxEmptyPollMs?: number;
    /** Default4096/max65536 samples per demand-driven pull. */ readonly maxSamples?: number;
    /** Default262144/max1048576 values. */ readonly maxValues?: number;
    /** Default8MiB/max64MiB. Whole retained buffers are counted. String storage uses8bytes/slot plus2bytes/UTF16 code unit. */ readonly maxRetainedBytes?: number;
}
export declare class MentalabError extends Error {
    readonly code: "input" | "metadata" | "ownership" | "format" | "capacity" | "sequence";
    constructor(code: "input" | "metadata" | "ownership" | "format" | "capacity" | "sequence");
}
export interface MentalabChannelMetadata {
    readonly index: number;
    readonly name: string;
    readonly unit: "uV" | "mg" | "mdps" | "mgauss" | "1";
    readonly type: "ExG" | "ORN";
    /** False for the four XML-only quaternion rows of a nine-channel outlet. */
    readonly transmitted: boolean;
}
export interface MentalabMetadata<K extends MentalabKind = MentalabKind> {
    readonly profile: "mentalab-explorepy-e0263d7";
    readonly kind: K;
    readonly descriptor: Readonly<LslDescriptor>;
    /** Publisher description; marker outlets omit manufacturer and channel descriptions. */
    readonly manufacturer: K extends "markers" ? null : "Mentalab";
    /** Complete XML channel descriptions, including non-transmitted quaternion descriptions. Empty for markers. */
    readonly channels: readonly MentalabChannelMetadata[];
    readonly clock: "publisher-push-time-no-utc";
    /** Published ExG values are already converted and rounded by explorepy. No ADC/status packet reconstruction. */
    readonly values: K extends "exg" ? "publisher-scaled-rounded-uV" : K extends "orientation" ? "publisher-scaled-motion" : "publisher-marker-strings";
}
export interface MentalabReading<C extends MentalabConfig = MentalabConfig> {
    readonly batch: C extends MentalabMarkersConfig ? LslStringBatch : LslFloat32Batch;
    readonly mentalab: MentalabMetadata<C["kind"]>;
}
export interface MentalabSampleClock {
    readonly source: Readonly<SourceIdentity>;
    readonly streamId: string;
    readonly sequence: number;
    readonly sampleRateHz: number;
    readonly clockId: string;
    /** Original source LSL seconds. Not device capture time or UTC; no automatic clock correction/resampling. */
    readonly timestamps: Float64Array;
}
export interface MentalabSignal<M extends MentalabMetric = MentalabMetric> extends MentalabSampleClock {
    readonly metric: M;
    readonly channels: readonly {
        readonly key: string;
        readonly label: string;
        readonly index: number;
        readonly unit: "uV";
        readonly values: Float32Array;
    }[];
    readonly mentalab: MentalabMetadata<"exg">;
}
export interface MentalabQuaternion {
    readonly unit: "1";
    readonly w: Float32Array;
    readonly x: Float32Array;
    readonly y: Float32Array;
    readonly z: Float32Array;
}
export interface MentalabMotion<K extends "accelerometer" | "gyroscope" | "magnetometer", N extends 9 | 13 = 9 | 13> extends MentalabSampleClock {
    readonly kind: K;
    readonly unit: K extends "accelerometer" ? "mg" : K extends "gyroscope" ? "mdps" : "mgauss";
    readonly x: Float32Array;
    readonly y: Float32Array;
    readonly z: Float32Array;
    /** No re-normalization, frame inference or orientation reconstruction. Absent on9-row outlets. */
    readonly quaternion: N extends 13 ? MentalabQuaternion : undefined;
    readonly mentalab: MentalabMetadata<"orientation">;
}
export interface MentalabMarkerRaw {
    readonly value: string;
    readonly timestamp: number;
    readonly clockId: string;
    readonly channel: "channel:0";
}
export {};
