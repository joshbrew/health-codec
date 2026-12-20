import type { SourceIdentity } from "../../../core/index.js";
/** Exact public Python5.3 channel enum codes;no physiology inference from a name or UNI type. */
export declare const tmsiSdkChannelTypes: Readonly<{
    unknown: 0;
    unipolar: 1;
    bipolar: 2;
    auxiliary: 3;
    sensor: 4;
    status: 5;
    counter: 6;
    impedance: 7;
    cyclingStatus: 8;
    allTypes: 9;
}>;
export interface TmsiSdkChannel {
    /** Original device channel index,not the emitted sample row offset. SAGA emits active signal channels;APEX signal includes all channels. */ readonly channelIndex: number;
    readonly name: string;
    /** Original SDK channel-unit text. SDK SampleData is already converted;do not scale a second time. */ readonly unit: string;
    /** Original numeric ChannelType. Unknown uint16 values stay raw. */ readonly channelType: number;
    readonly format: number;
    readonly exponent: number;
    /** Original exponent divider,including -1. No resampling is performed. */ readonly channelDivider: number;
    readonly impedanceDivider: number;
    /** Original SDK reported per-channel frequency,including0 when unavailable. */ readonly sampleRateHz: number;
    readonly bandwidth: number;
    readonly reference: 0 | 1;
}
export interface TmsiSdkApexImpedanceChannel {
    readonly channelIndex: number;
    readonly name: string;
    /** Independent original strings from the APEX impedance metadata;never assumed equal. */ readonly realUnit: string;
    readonly imaginaryUnit: string;
}
interface MetadataBase {
    readonly profile: "tmsi-python-5.3.0.0-sample-data";
    readonly source: Readonly<SourceIdentity>;
    /** Exact uint32 serial,not a publisher source string or authenticated wearer identity. */ readonly serialNumber: number;
    /** Explicit host provenance;the data values alone cannot distinguish stored replay. */ readonly acquisition: "live" | "stored" | "unknown";
    /** Observed sample-set cadence,or null if not established. Not every channel's original rate. */ readonly sampleSetRateHz: number | null;
}
export type TmsiSdkMetadata = MetadataBase & ({
    readonly model: "saga" | "apex";
    readonly mode: "signal";
    readonly channels: readonly TmsiSdkChannel[];
} | {
    readonly model: "saga";
    readonly mode: "impedance";
    readonly channels: readonly TmsiSdkChannel[];
} | {
    readonly model: "apex";
    readonly mode: "impedance";
    readonly channels: readonly TmsiSdkApexImpedanceChannel[];
});
/** Mirror of public SampleData fields. Samples are sample-set-major interleaved.
 * Float64 preserves converted Python numbers and uint32 status/counter values that LSL float32 can round.
 * This is the post-SDK-conversion boundary,not original unconverted C float bit patterns.
 */
export interface TmsiSdkSampleData {
    readonly num_sample_sets: number;
    readonly num_samples_per_sample_set: number;
    readonly samples: Float64Array;
}
export interface TmsiSdkChunk {
    readonly source: Readonly<SourceIdentity>;
    /** Increasing host delivery sequence,not a device counter or loss estimate. */ readonly sequence: number;
    /** Host monotonic receipt only;no synthesized UTC or per-sample timestamps. */ readonly receivedTimeNs: bigint;
    readonly sampleData: TmsiSdkSampleData;
}
export type TmsiSdkImpedance = {
    readonly model: "saga";
    readonly unit: "device-native";
    readonly channels: readonly {
        readonly channel: TmsiSdkChannel;
        readonly values: Float64Array;
    }[];
} | {
    readonly model: "apex";
    readonly channels: readonly {
        readonly channel: TmsiSdkApexImpedanceChannel;
        readonly real: Float64Array;
        readonly imaginary: Float64Array;
    }[];
};
export interface TmsiSdkReading extends TmsiSdkChunk {
    readonly metadata: Readonly<TmsiSdkMetadata>;
    /** Owned deinterleaved views of every original row;common projections share these arrays. */ readonly rows: readonly Float64Array[];
    /** SAGA original scalar rows or APEX real/imaginary row pairs;no magnitude,phase or impedance unit conversion. */ readonly impedance: TmsiSdkImpedance | null;
}
export interface TmsiSdkLimits {
    /** Default4096,max65536 sample sets. */ readonly maxSamples?: number;
    /** Default262144,max1048576 values across all rows. */ readonly maxValues?: number;
    /** Backing input and combined owned interleaved+deinterleaved bytes each checked;default8MiB,max64MiB. */ readonly maxRetainedBytes?: number;
}
export interface TmsiSdkConnection {
    readonly source: Readonly<SourceIdentity>;
    readonly ready: Promise<{
        readonly metadata: TmsiSdkMetadata;
    }>;
    readonly closed: boolean;
    read(): Promise<TmsiSdkChunk | null>;
    close(): Promise<unknown>;
}
export interface TmsiSdkSelection {
    /** Explicit original channel indices. Status,counter and impedance rows cannot be physiological signals. */ readonly eeg?: readonly number[];
    readonly emg?: readonly number[];
    readonly ecg?: readonly number[];
    readonly eog?: readonly number[];
}
export interface TmsiSdkSourceOptions<C extends TmsiSdkConnection> extends TmsiSdkLimits {
    readonly source: Readonly<SourceIdentity>;
    /** Newly owned SDK source/gateway. The host must bound its callback queue and copy native data before reuse. */ readonly connect: (signal: AbortSignal) => C | Promise<C>;
    readonly emptyPollMs?: number;
    readonly maxEmptyPollMs?: number;
}
export interface TmsiSdkSignal<M extends keyof TmsiSdkSelection = keyof TmsiSdkSelection> {
    readonly metric: M;
    readonly source: Readonly<SourceIdentity>;
    readonly sequence: number;
    readonly sampleCount: number;
    readonly sampleSetRateHz: number | null;
    readonly receivedTimeNs: bigint;
    readonly clock: "host-monotonic-receipt-no-utc";
    /** Native rates may differ. Values retain the SDK's emitted aligned rows,repeats and upstream conversions/masks. */
    readonly channels: readonly (TmsiSdkChannel & {
        readonly values: Float64Array;
    })[];
    /** All original status/counter/cycling rows,without bit decoding,counter repair or invented loss counts. */
    readonly stateRows: readonly (TmsiSdkChannel & {
        readonly values: Float64Array;
    })[];
}
export declare class TmsiSdkError extends Error {
    readonly code: "input" | "metadata" | "ownership" | "format" | "capacity" | "sequence";
    constructor(code: "input" | "metadata" | "ownership" | "format" | "capacity" | "sequence");
}
export {};
