import { type PullRoute } from "../../api/pull.js";
import { type ViatomFamily } from "./types.js";
import { type ViatomNativeFileAcquisition } from "./file-acquisition.js";
import type { ViatomS3RecordOptions, ViatomS3Recording, ViatomS3RecordMetadata, ViatomS3StoredSamples, ViatomS3RecordBlock, ViatomS3StoredSummary } from "./oxy-s3/recording-types.js";
import type { SourceIdentity } from "../../core/index.js";
export interface ViatomOxySleepAcquisition<A> {
    readonly source: SourceIdentity;
    acquire(signal: AbortSignal): Promise<{
        bytes: Uint8Array;
        receipt: ViatomNativeFileAcquisition<A, ViatomFamily> | null;
    }>;
}
export interface ViatomOxySleepConnection<P extends string, N extends string, I extends number, A> extends ViatomS3Recording<P, N, I> {
    /** Native metadata/START/END/clean-close evidence,or null for supplied bytes. */
    acquisition(): ViatomNativeFileAcquisition<A, ViatomFamily> | null;
}
export interface ViatomOxyStoredSleep {
    readonly summary: ViatomS3StoredSummary;
    readonly samples: ViatomS3StoredSamples;
    readonly interpretation: "vendor-summary-and-codes";
}
export interface ViatomOxyStoredSignal {
    readonly values: Uint8Array;
    readonly unit: "%" | "bpm";
    readonly startSample: number;
    readonly clockBasis: "sample-index";
    readonly sampleRateHz: null;
    readonly validity: "not-specified";
}
export type ViatomOxySleepReading<P extends string, N extends string, I extends number> = {
    readonly source: SourceIdentity;
    readonly metadata: ViatomS3RecordMetadata<P, N, I>;
} & ({
    readonly kind: "oxy-sleep-profile";
    readonly done: true;
} | {
    readonly kind: "oxy-sleep-data";
    readonly block: ViatomS3RecordBlock;
    readonly done: boolean;
});
export type ViatomOxySleepMapping = {
    readonly sleep?: true;
    readonly oxygenSaturation?: true;
    readonly heartRate?: true;
    readonly activity?: true;
    readonly profile?: true;
};
type Keys<M> = {
    [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
type Data<K, P extends string, N extends string, I extends number> = K extends "profile" ? ViatomS3RecordMetadata<P, N, I> : K extends "sleep" ? ViatomOxyStoredSleep : K extends "activity" ? ViatomS3StoredSamples : ViatomOxyStoredSignal;
type Routes<M, P extends string, N extends string, I extends number, A> = {
    readonly [K in Keys<M>]: PullRoute<ViatomOxySleepConnection<P, N, I, A>, ViatomOxySleepReading<P, N, I>> & {
        select(r: ViatomOxySleepReading<P, N, I>): Data<K, P, N, I> | undefined;
    };
};
/** Finite familiar sleep/SpO2/HR/activity/profile getters,complete raw blocks and one native cursor.
 * Supplied bytes or compact exact-name native acquisition;END and clean close precede parsing/exposure.
 * Sleep codes remain vendor data,no clinical stage or acquisition-clock reconstruction. */
export declare function oxySleepRecordingDevice<const M extends ViatomOxySleepMapping, P extends string, N extends string, I extends number, A>(mapping: M & Record<Exclude<keyof M, keyof ViatomOxySleepMapping>, never>, input: ViatomS3RecordOptions<P> & {
    readonly batchSamples?: number;
}, policy: {
    readonly profile: P;
    readonly model: N;
    readonly sdkModelId: I;
}, a: ViatomOxySleepAcquisition<A>): import("../../api/pull.js").PullDeviceDefinition<Record<string, never>, ViatomOxySleepConnection<P, N, I, A>, ViatomOxySleepReading<P, N, I>, Routes<M, P, N, I, A>>;
export {};
