import type { SourceIdentity } from "../../core/index.js";
import type { LslDescriptor, LslFloat32Batch } from "../../bridges/types.js";
import type { LslProfileConnection } from "../../bridges/lsl-profile.js";
export type TmsiMetric = "eeg" | "emg" | "ecg" | "eog";
export interface TmsiSelection {
    readonly key: string;
    readonly label: string;
    /** Exact advertised native unit. No implicit microvolt/volt scaling. */
    readonly unit: string;
}
/** Explicit physiological assignment: the publisher labels all UNI channels except CREF as EEG, even in EMG workflows. */
export interface TmsiConfig {
    readonly uid: string;
    /** Exact observed source_id, tmsi-<serial>. Metadata is a publisher claim, not authenticated device identity. */
    readonly sourceId: string;
    readonly eeg?: readonly TmsiSelection[];
    readonly emg?: readonly TmsiSelection[];
    readonly ecg?: readonly TmsiSelection[];
    readonly eog?: readonly TmsiSelection[];
}
export interface TmsiLslConnection extends LslProfileConnection {
}
export interface TmsiDeviceOptions<Input, C extends TmsiLslConnection> {
    /** Host-owned explicit inlet/gateway. Borrowed or previously used connections are rejected. */
    readonly connect: (input: Input, signal: AbortSignal) => C | Promise<C>;
    readonly emptyPollMs?: number;
    readonly maxEmptyPollMs?: number;
    /** Default4096/max65536 samples per pull. */
    readonly maxSamples?: number;
    /** Default262144/max1048576 values across all source rows. */
    readonly maxValues?: number;
    /** Input backing buffers and owned output each bounded, default8MiB/max64MiB. */
    readonly maxRetainedBytes?: number;
}
export declare class TmsiError extends Error {
    readonly code: "input" | "metadata" | "ownership" | "format" | "capacity" | "sequence";
    constructor(code: "input" | "metadata" | "ownership" | "format" | "capacity" | "sequence");
}
export interface TmsiChannelMetadata extends TmsiSelection {
    readonly index: number;
    readonly type: "EEG" | "STATUS" | "COUNTER" | "-";
}
export interface TmsiMetadata {
    readonly profile: "tmsi-python-5.3";
    readonly manufacturer: "TMSi";
    readonly descriptor: Readonly<LslDescriptor>;
    readonly channels: readonly TmsiChannelMetadata[];
    /** Publisher description only, never applied to samples or equated to native inlet clock correction. */
    readonly synchronization: {
        readonly offsetMeanSeconds: number;
        readonly offsetStdSeconds: 0.0008;
    };
    /** push_chunk(..., local_clock()) supplies the final sample time; earlier times are reconstructed by LSL from nominal rate. */
    readonly clock: "publisher-chunk-end-local-clock";
    /** APEX stored-file and live routes use the same publisher schema. This adapter cannot distinguish them. */
    readonly acquisition: "live-or-replay-not-advertised";
}
export interface TmsiReading {
    /** Owned full source batch, including STATUS, COUNTER, CREF and all unmapped auxiliary rows. */
    readonly batch: LslFloat32Batch;
    readonly tmsi: TmsiMetadata;
}
export interface TmsiSignal<M extends TmsiMetric = TmsiMetric> {
    /** Host-selected interpretation, not native channel type discovery. */
    readonly metric: M;
    readonly source: Readonly<SourceIdentity>;
    readonly streamId: string;
    readonly sequence: number;
    readonly sampleRateHz: number;
    readonly clockId: string;
    readonly timestamps: Float64Array;
    readonly channels: readonly (TmsiChannelMetadata & {
        readonly values: Float32Array;
    })[];
    readonly tmsi: TmsiMetadata;
}
