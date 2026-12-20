import { type PullRoute } from "../../api/pull.js";
import type { SourceIdentity } from "../../core/index.js";
import { type ViatomFamily, type ViatomRecordHeader, type ViatomRecordBlock } from "./types.js";
import type { ViatomNativeFileAcquisition } from "./file-acquisition.js";
import type { ViatomOxySleepAcquisition } from "./oxy-sleep-device.js";
export interface ViatomOxyClassicRecordPolicy<P extends string> {
    readonly profile: P;
    readonly expectedVersion: 3 | 5;
    readonly maxBytes?: number;
    readonly maxSamples?: number;
    readonly batchSamples?: number;
}
export interface ViatomOxyClassicStoredMetadata<P extends string, N extends string, I extends number> {
    readonly profile: P;
    readonly model: N;
    readonly sdkModelId: I;
    readonly recording: ViatomRecordHeader & {
        readonly family: "oxy";
        readonly stride: 5;
    };
}
export interface ViatomOxyClassicStoredConnection<P extends string, N extends string, I extends number, A> {
    readonly closed: boolean;
    metadata(): ViatomOxyClassicStoredMetadata<P, N, I>;
    bytes(): Uint8Array;
    readBlock(samples?: number): ViatomRecordBlock;
    acquisition(): ViatomNativeFileAcquisition<A, ViatomFamily> | null;
    close(): void;
}
export type ViatomOxyClassicMapping = {
    readonly oxygenSaturation?: true;
    readonly heartRate?: true;
    readonly activity?: true;
    readonly profile?: true;
};
export type ViatomOxyClassicStoredReading<P extends string, N extends string, I extends number> = {
    readonly source: SourceIdentity;
    readonly metadata: ViatomOxyClassicStoredMetadata<P, N, I>;
} & ({
    readonly kind: "profile";
    readonly done: true;
} | {
    readonly kind: "data";
    readonly block: ViatomRecordBlock;
    readonly done: boolean;
});
type Keys<M> = {
    [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
type Data<K, P extends string, N extends string, I extends number> = K extends "profile" ? ViatomOxyClassicStoredMetadata<P, N, I> : K extends "activity" ? ViatomRecordBlock : {
    readonly values: K extends "heartRate" ? Uint16Array : Uint8Array;
    readonly invalid: Uint8Array;
    readonly unit: "%" | "bpm";
    readonly sampleIndices: Uint32Array;
    readonly clockBasis: "sample-index";
};
type Routes<M, P extends string, N extends string, I extends number, A> = {
    readonly [K in Keys<M>]: PullRoute<ViatomOxyClassicStoredConnection<P, N, I, A>, ViatomOxyClassicStoredReading<P, N, I>> & {
        select(r: ViatomOxyClassicStoredReading<P, N, I>): Data<K, P, N, I> | undefined;
    };
};
export declare function oxyClassicRecordingPolicy<P extends string>(input: ViatomOxyClassicRecordPolicy<P>, profile: P): {
    profile: P;
    expectedVersion: 3 | 5;
    maxBytes: number;
    maxSamples: number;
    batchSamples: number;
};
/** One finite product-bound Oxy40 projection;the original Oxy decoder remains authoritative for bytes/flags/clocks/sentinels. */
export declare function oxyClassicRecordingDevice<const M extends ViatomOxyClassicMapping, P extends string, N extends string, I extends number, A>(mapping: M & Record<Exclude<keyof M, keyof ViatomOxyClassicMapping>, never>, input: ViatomOxyClassicRecordPolicy<P>, policy: {
    readonly profile: P;
    readonly model: N;
    readonly sdkModelId: I;
}, a: ViatomOxySleepAcquisition<A>): import("../../api/pull.js").PullDeviceDefinition<Record<string, never>, ViatomOxyClassicStoredConnection<P, N, I, A>, ViatomOxyClassicStoredReading<P, N, I>, Routes<M, P, N, I, A>>;
export {};
