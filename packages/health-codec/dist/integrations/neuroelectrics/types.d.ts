import type { HealthEvent } from "../../api/types.js";
export declare class NeuroelectricsError extends Error {
    readonly code: "input" | "format" | "capacity" | "aborted" | "closed" | "busy" | "empty";
    readonly line: number;
    constructor(code: "input" | "format" | "capacity" | "aborted" | "closed" | "busy" | "empty", line?: number);
}
/** A fresh stream per operation; no filesystem path, gzip or implicit network access. */
export type NeuroelectricsInput = string | Uint8Array | AsyncIterable<Uint8Array>;
export interface NeuroelectricsInfo {
    /** Exact decoded companion text, including unknown sections, trigger descriptions and filter notes. */
    readonly text: string;
    readonly fields: readonly {
        readonly key: string;
        readonly value: string;
        readonly line: number;
    }[];
    readonly deviceClass?: string;
    readonly deviceId?: string;
    readonly communicationType?: string;
    readonly softwareVersion?: string;
    readonly firmwareVersion?: string;
    readonly infoVersion?: string;
    readonly operatingSystem?: string;
    readonly sdCardFilename?: string;
    readonly additionalChannel?: string;
    readonly totalChannels?: number;
    readonly configuredDurationSeconds?: number;
    /** Native declaration, which may include a parenthesized percentage. Not repaired from row timing. */
    readonly packetLoss?: string;
    readonly filters: {
        readonly line?: string;
        readonly fir?: string;
        readonly eogCorrection?: string;
        readonly reference?: string;
    };
    readonly eegChannels?: number;
    readonly eegRecords?: number;
    readonly eegSamplingRateHz?: number;
    readonly effectiveEegSamplingRateHz?: number;
    readonly eegUnit?: string;
    /** Native Unix millisecond claim, not host clock verification. */
    readonly startTimestampMs?: number;
    readonly accelerometerEnabled?: boolean;
    readonly accelerometerChannels?: number;
    readonly accelerometerSamplingRateHz?: number;
    readonly accelerometerUnit?: string;
    readonly montage: readonly {
        readonly channel: number;
        readonly label: string;
    }[];
}
export interface NeuroelectricsLayout {
    /** Ordered native EEG columns. No model/montage inference; stimulation-channel -1 values remain unchanged. */
    readonly eeg: readonly {
        readonly label: string;
    }[];
    /** Explicit unit: vendor examples differ between mm/s^2 and mg. Rows retain the EEG-aligned values, even when the physical motion rate differs. */
    readonly accelerometer?: {
        readonly unit: string;
    };
    /** Optional native AddSensor column, after motion and before marker. Interpretation is host supplied. */
    readonly additional?: {
        readonly label: string;
        readonly unit?: string;
    };
    /** Optional native nominal EEG rate; no default or clock reconstruction. */
    readonly sampleRateHz?: number;
    /** Parsed companion file; original text/unknown fields are retained and supplied facts cross-checked against layout. */
    readonly info?: NeuroelectricsInfo;
}
export interface NeuroelectricsReadOptions {
    /** Default1024, maximum65536, reduced by neither inference nor silent truncation. */
    readonly batchSamples?: number;
    /** Default16MiB, maximum8GiB across the stream. */
    readonly maxBytes?: number;
    /** Default1million, maximum1billion. */
    readonly maxRows?: number;
    /** Default1MiB, maximum16MiB; source chunks larger than this are rejected. */
    readonly maxChunkBytes?: number;
    /** Default16MiB, maximum64MiB for one batch's cells and numeric arrays. */
    readonly maxBatchBytes?: number;
    readonly signal?: AbortSignal;
}
export interface NeuroelectricsColumn {
    /** Zero-based exact native position. */
    readonly column: number;
    readonly label: string;
    readonly kind: "eeg" | "accelerometer" | "additional" | "marker" | "timestamp";
    readonly unit?: string;
    readonly values: Float64Array;
}
export interface NeuroelectricsBatch {
    readonly format: "neuroelectrics-easy";
    readonly firstSample: number;
    readonly sampleCount: number;
    readonly layout: NeuroelectricsLayout;
    /** Full ordered native columns, including additional sensor/marker and source Unix milliseconds. */
    readonly columns: readonly NeuroelectricsColumn[];
    /** Original decoded numeric cells, preserving decimal/exponent spellings; no invalid row is skipped. Not a byte-for-byte copy of separators/line endings. */
    readonly rows: readonly {
        readonly line: number;
        readonly cells: readonly string[];
    }[];
}
export interface NeuroelectricsEeg {
    readonly unit: "nV";
    readonly channels: readonly NeuroelectricsColumn[];
    readonly timestampsMs: Float64Array;
    readonly sampleRateHz?: number;
}
export interface NeuroelectricsMotion {
    readonly unit: string;
    readonly x: Float64Array;
    readonly y: Float64Array;
    readonly z: Float64Array;
    readonly timestampsMs: Float64Array;
    /** Native acquisition rate, if declared; values remain aligned to recording rows, without deduplication or resampling. */
    readonly sampleRateHz?: number;
}
export type NeuroelectricsEvents = readonly HealthEvent[];
