import type { SourceIdentity } from "../../../core/index.js";
import { type PullRoute } from "../../../api/pull.js";
import type { ViatomCheckmeProAcquisition } from "./native-types.js";
import type { ViatomCheckmeProRecordingOptions, ViatomCheckmeProRecordingSourceOptions, ViatomCheckmeProRecording, ViatomCheckmeProRecordingHeader, ViatomCheckmeProSampleBlock, ViatomCheckmeProRecordedEcg, ViatomCheckmeProRecordedHeartRate, ViatomCheckmeProSleepOptions, ViatomCheckmeProSleep, ViatomCheckmeProSleepHeader, ViatomCheckmeProSleepPoints } from "./recording-types.js";
type Keys<M> = {
    [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
export type ViatomCheckmeProRecordingDeviceOptions = ViatomCheckmeProRecordingOptions & ViatomCheckmeProRecordingSourceOptions & {
    readonly batchSamples?: number;
};
export type ViatomCheckmeProRecordingReading = {
    readonly kind: "checkme-pro-ecg";
    readonly source: SourceIdentity;
    readonly metadata: ViatomCheckmeProRecordingHeader;
    readonly block: ViatomCheckmeProSampleBlock<ViatomCheckmeProRecordedEcg>;
} | {
    readonly kind: "checkme-pro-heart-rate";
    readonly source: SourceIdentity;
    readonly metadata: ViatomCheckmeProRecordingHeader;
    readonly block: ViatomCheckmeProSampleBlock<ViatomCheckmeProRecordedHeartRate>;
} | {
    readonly kind: "checkme-pro-recording-profile";
    readonly source: SourceIdentity;
    readonly metadata: ViatomCheckmeProRecordingHeader;
};
export interface ViatomCheckmeProRecordingConnection extends ViatomCheckmeProRecording {
    acquisition(): ViatomCheckmeProAcquisition | null;
    read(metric: "ecg" | "heartRate"): Promise<ViatomCheckmeProRecordingReading>;
}
type EcgMapping = {
    readonly ecg?: true;
    readonly heartRate?: true;
    readonly profile?: true;
};
type EcgRoutes<M> = {
    readonly [K in Keys<M>]: PullRoute<ViatomCheckmeProRecordingConnection, ViatomCheckmeProRecordingReading> & {
        select(r: ViatomCheckmeProRecordingReading): (K extends "profile" ? ViatomCheckmeProRecordingHeader : K extends "ecg" ? ViatomCheckmeProRecordedEcg : ViatomCheckmeProRecordedHeartRate) | undefined;
    };
};
/** Selected stored ECG500Hz and native HR words,with independent finite cursors/leases. Native download/END/close precedes reader publication. */
export declare function viatomCheckmeProRecordingDevice<const M extends EcgMapping>(selected: M & Record<Exclude<keyof M, keyof EcgMapping>, never>, input: ViatomCheckmeProRecordingDeviceOptions): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, ViatomCheckmeProRecordingConnection, ViatomCheckmeProRecordingReading, EcgRoutes<M>>;
export type ViatomCheckmeProSleepDeviceOptions = ViatomCheckmeProSleepOptions & ViatomCheckmeProRecordingSourceOptions & {
    readonly batchPoints?: number;
};
export type ViatomCheckmeProSleepReading = {
    readonly kind: "checkme-pro-sleep-points";
    readonly source: SourceIdentity;
    readonly metadata: ViatomCheckmeProSleepHeader;
    readonly block: ViatomCheckmeProSampleBlock<ViatomCheckmeProSleepPoints>;
} | {
    readonly kind: "checkme-pro-sleep-profile";
    readonly source: SourceIdentity;
    readonly metadata: ViatomCheckmeProSleepHeader;
};
export interface ViatomCheckmeProSleepConnection extends ViatomCheckmeProSleep {
    acquisition(): ViatomCheckmeProAcquisition | null;
    read(): Promise<ViatomCheckmeProSleepReading>;
}
type SleepMapping = {
    readonly sleep?: true;
    readonly heartRate?: true;
    readonly oxygenSaturation?: true;
    readonly profile?: true;
};
export interface ViatomCheckmeProSleepMetric<R> {
    readonly values: Uint8Array;
    readonly unit: R extends "heartRate" ? "bpm" : "%";
    readonly startPoint: number;
    readonly pointIntervalSeconds: 2;
    readonly sampleRateHz: 0.5;
    readonly clockBasis: "point-index";
    readonly validity: "not-specified";
}
type SleepRoutes<M> = {
    readonly [K in Keys<M>]: PullRoute<ViatomCheckmeProSleepConnection, ViatomCheckmeProSleepReading> & {
        select(r: ViatomCheckmeProSleepReading): (K extends "profile" ? ViatomCheckmeProSleepHeader : K extends "sleep" ? ViatomCheckmeProSleepPoints : ViatomCheckmeProSleepMetric<K>) | undefined;
    };
};
/** Paired native oxygen/pulse points every2s,not stages. Sleep/HR/oxygen routes share one exclusive point cursor;profile is nonconsuming. */
export declare function viatomCheckmeProSleepDevice<const M extends SleepMapping>(selected: M & Record<Exclude<keyof M, keyof SleepMapping>, never>, input: ViatomCheckmeProSleepDeviceOptions): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, ViatomCheckmeProSleepConnection, ViatomCheckmeProSleepReading, SleepRoutes<M>>;
export {};
