import { type SourceIdentity } from "../../../core/index.js";
import { type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import { type ViatomCheckmeLeSourceOptions, type ViatomCheckmeLeRecordingSourceOptions, type ViatomCheckmeLeAcquisition } from "./acquire.js";
import type { ViatomCheckmeLeLogKind, ViatomCheckmeLeLogOptions, ViatomCheckmeLeLog, ViatomCheckmeLeLogHeader, ViatomCheckmeLeLogBlock, ViatomCheckmeLeCalendar, ViatomCheckmeLeRecordingOptions, ViatomCheckmeLeRecording, ViatomCheckmeLeRecordingHeader, ViatomCheckmeLeWave, ViatomCheckmeLeHeartRate, ViatomCheckmeLeSampleBlock } from "./types.js";
export type ViatomCheckmeLeLogDeviceOptions<K extends ViatomCheckmeLeLogKind = ViatomCheckmeLeLogKind> = ViatomCheckmeLeLogOptions<K> & ViatomCheckmeLeSourceOptions & {
    /** Default256,max4096 complete rows. */ readonly batchRecords?: number;
};
export type ViatomCheckmeLeLogMapping<K extends ViatomCheckmeLeLogKind> = {
    readonly events?: true;
    readonly profile?: true;
} & (K extends "oximetry" | "daily-check" ? {
    readonly heartRate?: true;
    readonly oxygenSaturation?: true;
} : K extends "temperature" ? {
    readonly temperature?: true;
} : Record<never, never>);
export type ViatomCheckmeLeLogReading<K extends ViatomCheckmeLeLogKind = ViatomCheckmeLeLogKind> = {
    readonly kind: "checkme-le-log";
    readonly source: SourceIdentity;
    readonly metadata: ViatomCheckmeLeLogHeader<K>;
    readonly block: ViatomCheckmeLeLogBlock<K>;
} | {
    readonly kind: "checkme-le-log-profile";
    readonly source: SourceIdentity;
    readonly metadata: ViatomCheckmeLeLogHeader<K>;
};
export interface ViatomCheckmeLeLogConnection<K extends ViatomCheckmeLeLogKind = ViatomCheckmeLeLogKind> extends ViatomCheckmeLeLog<K> {
    acquisition(): ViatomCheckmeLeAcquisition | null;
    read(): Promise<ViatomCheckmeLeLogReading<K>>;
}
export interface ViatomCheckmeLeLogMetric<K extends ViatomCheckmeLeLogKind, R> {
    readonly values: R extends "temperature" ? Float32Array : R extends "heartRate" ? K extends "oximetry" ? Uint8Array : Uint16Array : Uint8Array;
    readonly unit: R extends "temperature" ? "degC" : R extends "heartRate" ? "bpm" : "%";
    /** Only documented oximetry zero readings are marked invalid. Other record validity is not specified. */
    readonly invalid: Uint8Array | null;
    readonly validity: "zero-invalid" | "not-specified";
    readonly recordIndices: Uint32Array;
    readonly calendars: readonly ViatomCheckmeLeCalendar[];
    readonly clockBasis: "record-index";
}
type Keys<M> = {
    [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
type LogRoutes<M, K extends ViatomCheckmeLeLogKind> = {
    readonly [R in Keys<M>]: PullRoute<ViatomCheckmeLeLogConnection<K>, ViatomCheckmeLeLogReading<K>> & {
        select(r: ViatomCheckmeLeLogReading<K>): (R extends "profile" ? ViatomCheckmeLeLogHeader<K> : R extends "events" ? HealthEventBatch<ViatomCheckmeLeLogReading<K>> : ViatomCheckmeLeLogMetric<K, R>) | undefined;
    };
};
/** Finite Checkme LE records. Selected kind constrains getter hints;ECG index rows do not invent waveform or HR. */
export declare function viatomCheckmeLeLogDevice<const K extends ViatomCheckmeLeLogKind, const M extends ViatomCheckmeLeLogMapping<K>>(mapping: M & Record<Exclude<keyof M, keyof ViatomCheckmeLeLogMapping<K>>, never>, input: ViatomCheckmeLeLogDeviceOptions<K>): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, ViatomCheckmeLeLogConnection<K>, ViatomCheckmeLeLogReading<K>, LogRoutes<M, K>>;
export type ViatomCheckmeLeRecordingDeviceOptions = ViatomCheckmeLeRecordingOptions & ViatomCheckmeLeRecordingSourceOptions & {
    /** Default256,max4096 per independent ECG/HR cursor. */ readonly batchSamples?: number;
};
export type ViatomCheckmeLeRecordingReading = {
    readonly kind: "checkme-le-ecg";
    readonly source: SourceIdentity;
    readonly metadata: ViatomCheckmeLeRecordingHeader;
    readonly block: ViatomCheckmeLeSampleBlock<ViatomCheckmeLeWave>;
} | {
    readonly kind: "checkme-le-heart-rate";
    readonly source: SourceIdentity;
    readonly metadata: ViatomCheckmeLeRecordingHeader;
    readonly block: ViatomCheckmeLeSampleBlock<ViatomCheckmeLeHeartRate>;
} | {
    readonly kind: "checkme-le-recording-profile";
    readonly source: SourceIdentity;
    readonly metadata: ViatomCheckmeLeRecordingHeader;
};
export interface ViatomCheckmeLeRecordingConnection extends ViatomCheckmeLeRecording {
    acquisition(): ViatomCheckmeLeAcquisition | null;
    read(metric: "ecg" | "heartRate"): Promise<ViatomCheckmeLeRecordingReading>;
}
type RecordingMapping = {
    readonly ecg?: true;
    readonly heartRate?: true;
    readonly profile?: true;
};
type RecordingRoutes<M> = {
    readonly [R in Keys<M>]: PullRoute<ViatomCheckmeLeRecordingConnection, ViatomCheckmeLeRecordingReading> & {
        select(r: ViatomCheckmeLeRecordingReading): (R extends "profile" ? ViatomCheckmeLeRecordingHeader : R extends "ecg" ? ViatomCheckmeLeWave : ViatomCheckmeLeHeartRate) | undefined;
    };
};
/** One original file,two independent finite500Hz ECG/1Hz HR cursors. Summary data is distinct from samples. */
export declare function viatomCheckmeLeRecordingDevice<const M extends RecordingMapping>(mapping: M & Record<Exclude<keyof M, keyof RecordingMapping>, never>, input: ViatomCheckmeLeRecordingDeviceOptions): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, ViatomCheckmeLeRecordingConnection, ViatomCheckmeLeRecordingReading, RecordingRoutes<M>>;
export {};
