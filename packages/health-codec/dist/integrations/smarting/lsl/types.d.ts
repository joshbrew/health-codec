import type { SourceIdentity } from "../../../core/index.js";
import type { LslDescriptor, LslFloat32Batch, LslDouble64Batch } from "../../../bridges/types.js";
import type { LslProfileConnection } from "../../../bridges/lsl-profile.js";
export type SmartingLslFormat = "float32" | "double64";
/** All observed native rows,not just EEG. Native missing units/labels must use the actual receiver descriptor's fallback values. */
export interface SmartingLslChannel {
    readonly key: string;
    readonly label: string;
    readonly unit: string;
}
/** Explicit host interpretation;values are never rescaled or relabeled in raw. */
export interface SmartingLslEegSelection {
    readonly rows: readonly string[];
    readonly unit: string;
}
/** Positional axes supplied by the host;never inferred from labels or model. */
export interface SmartingLslAxesSelection {
    readonly x: string;
    readonly y: string;
    readonly z: string;
    readonly unit: string;
}
/** Host-pinned observed SMARTING outlet,not an assumed manufacturer-wide schema. One mixed outlet may include EEG,motion,and other rows. */
export interface SmartingLslConfig {
    readonly uid: string;
    readonly sourceId: string;
    readonly name: string;
    readonly type: string;
    /** Actual observed regular outlet rate. Motion may have been upsampled by the publisher;no100Hz reconstruction. */ readonly sampleRateHz: number;
    readonly format: SmartingLslFormat;
    readonly channels: readonly SmartingLslChannel[];
    readonly eeg?: SmartingLslEegSelection;
    readonly gyroscope?: SmartingLslAxesSelection;
    readonly accelerometer?: SmartingLslAxesSelection;
    readonly magnetometer?: SmartingLslAxesSelection;
}
export declare class SmartingLslError extends Error {
    readonly code: "input" | "metadata" | "format" | "capacity" | "sequence" | "ownership";
    constructor(code: "input" | "metadata" | "format" | "capacity" | "sequence" | "ownership");
}
export type SmartingLslBatch<F extends SmartingLslFormat = SmartingLslFormat> = F extends "double64" ? LslDouble64Batch : LslFloat32Batch;
export type SmartingLslValues<F extends SmartingLslFormat = SmartingLslFormat> = F extends "double64" ? Float64Array : Float32Array;
export interface SmartingLslMetadata {
    readonly profile: "host-pinned-smarting-lsl";
    /** Original checked descriptor and full bounded XML;unknown extensions remain in XML. Not authenticated hardware identity. */ readonly descriptor: Readonly<LslDescriptor>;
    readonly clock: "original-lsl-seconds-not-utc";
    readonly unitProvenance: "host-selected-row-map-native-units-retained";
    readonly processing: "publisher-processing-unknown-not-reversed";
}
export interface SmartingLslReading<F extends SmartingLslFormat = SmartingLslFormat> {
    readonly batch: SmartingLslBatch<F>;
    readonly smarting: SmartingLslMetadata;
}
/** Full native profile,including unmapped/battery/quality/auxiliary rows without inventing their meaning. */
export interface SmartingLslProfile<F extends SmartingLslFormat = SmartingLslFormat> {
    readonly source: Readonly<SourceIdentity>;
    readonly streamId: string;
    readonly sequence: number;
    readonly sampleRateHz: number;
    readonly clockId: string;
    readonly timestamps: Float64Array;
    readonly channels: SmartingLslBatch<F>["channels"];
    readonly smarting: SmartingLslMetadata;
}
export interface SmartingLslEeg<F extends SmartingLslFormat = SmartingLslFormat> extends SmartingLslProfile<F> {
    readonly unit: string;
}
export interface SmartingLslMotion<F extends SmartingLslFormat = SmartingLslFormat> extends Omit<SmartingLslProfile<F>, "channels"> {
    readonly unit: string;
    readonly x: SmartingLslValues<F>;
    readonly y: SmartingLslValues<F>;
    readonly z: SmartingLslValues<F>;
}
/** Existing native inlet or explicit browser gateway;all concrete native methods remain on .api.connection(). */
export interface SmartingLslConnection extends LslProfileConnection {
}
export interface SmartingLslOptions<Input, C extends SmartingLslConnection> {
    readonly connect: (input: Input, signal: AbortSignal) => C | Promise<C>;
    /** Default4096,max65536 samples per pull,including every native row. */ readonly maxSamples?: number;
    /** Default262144,max1048576 samples*rows. */ readonly maxValues?: number;
    /** Default8MiB,max64MiB;whole retained backing allocations and output budget checked independently. */ readonly maxRetainedBytes?: number;
    readonly emptyPollMs?: number;
    readonly maxEmptyPollMs?: number;
}
