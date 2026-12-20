import type { SourceIdentity } from "../../../core/index.js";
import type { LslFloat32Batch, LslInt32Batch, LslDescriptor } from "../../../bridges/types.js";
import type { LslProfileConnection } from "../../../bridges/lsl-profile.js";
export type NeuroelectricsLslKind = "eeg" | "accelerometer" | "events" | "quality";
interface Base {
    /** Observed exact outlet UID, not a device model or guessed suffix. */ readonly uid: string;
    /** Explicit observed source_id; not authenticated wearer identity. */ readonly sourceId: string;
    /** Complete observed row order, including native fallback labels/units if XML omits them. */
    readonly channels: readonly {
        readonly key: string;
        readonly label: string;
        readonly unit: string;
    }[];
}
export type NeuroelectricsLslConfig = Base & ({
    readonly kind: "eeg";
    readonly unit: "microvolts" | "uV" | "µV";
} | {
    readonly kind: "accelerometer";
    readonly unit: string;
    readonly axes: {
        readonly x: string;
        readonly y: string;
        readonly z: string;
    };
} | {
    readonly kind: "events";
    readonly unit: "code";
} | {
    readonly kind: "quality";
    readonly unit: "device-native";
});
export declare class NeuroelectricsLslError extends Error {
    readonly code: "input" | "metadata" | "format" | "capacity" | "sequence" | "ownership";
    constructor(code: "input" | "metadata" | "format" | "capacity" | "sequence" | "ownership");
}
export interface NeuroelectricsLslMetadata {
    readonly profile: "nic-historical-lsl";
    readonly kind: NeuroelectricsLslKind;
    readonly unit: string;
    /** Complete original bounded XML and checked native descriptor; unknown extensions retained in xml. */ readonly descriptor: Readonly<LslDescriptor>;
    readonly clock: "original-lsl-seconds-not-utc";
    readonly processing: "publisher-processing-not-reversed";
    /** Units are an explicit host-selected profile assertion; missing native units are not rewritten. */ readonly unitProvenance: "host-selected-nic-profile";
}
export type NeuroelectricsLslBatch<K extends NeuroelectricsLslKind> = K extends "events" ? LslInt32Batch : LslFloat32Batch;
export interface NeuroelectricsLslReading<K extends NeuroelectricsLslKind = NeuroelectricsLslKind> {
    readonly batch: NeuroelectricsLslBatch<K>;
    readonly neuroelectrics: NeuroelectricsLslMetadata;
}
export interface NeuroelectricsLslSignal<K extends NeuroelectricsLslKind = NeuroelectricsLslKind> {
    readonly source: Readonly<SourceIdentity>;
    readonly streamId: string;
    readonly sequence: number;
    readonly sampleRateHz: number;
    readonly clockId: string;
    readonly timestamps: Float64Array;
    readonly unit: string;
    readonly channels: NeuroelectricsLslBatch<K>["channels"];
    readonly neuroelectrics: NeuroelectricsLslMetadata;
}
export interface NeuroelectricsLslMotion extends Omit<NeuroelectricsLslSignal<"accelerometer">, "channels"> {
    readonly x: Float32Array;
    readonly y: Float32Array;
    readonly z: Float32Array;
}
/** Existing isolated LSL inlet or an explicitly supplied gateway with the same concrete contract. */
export interface NeuroelectricsLslConnection extends LslProfileConnection {
}
export interface NeuroelectricsLslOptions<Input, C extends NeuroelectricsLslConnection> {
    readonly connect: (input: Input, signal: AbortSignal) => C | Promise<C>;
    /** Default4096,max65536; no resampling or inferred alignment with other outlets. */ readonly maxSamples?: number;
    /** Default262144,max1048576 across every native row. */ readonly maxValues?: number;
    /** Default8MiB,max64MiB; retained backing buffers and owned output each charged separately. */ readonly maxRetainedBytes?: number;
    readonly emptyPollMs?: number;
    readonly maxEmptyPollMs?: number;
}
export {};
