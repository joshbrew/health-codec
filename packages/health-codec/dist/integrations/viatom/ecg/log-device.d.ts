import { type SourceIdentity } from "../../../core/index.js";
import { type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import type { ViatomEcgLog, ViatomEcgLogProfile, ViatomEcgLogOptions, ViatomEcgLogReading, ViatomEcgLogHeader, ViatomEcgLogBlock } from "./log-types.js";
export type ViatomEcgLogDeviceOptions<P extends ViatomEcgLogProfile = ViatomEcgLogProfile> = ViatomEcgLogOptions<P> & {
    readonly source: SourceIdentity;
    readonly open: (signal: AbortSignal) => Uint8Array | Promise<Uint8Array>;
    /** Default256,max4096 rows per demand read. */
    readonly batchRecords?: number;
};
export interface ViatomEcgLogConnection<P extends ViatomEcgLogProfile = ViatomEcgLogProfile> extends ViatomEcgLog<P> {
    read(): Promise<ViatomEcgLogReading<P>>;
}
export type ViatomEcgLogMapping<P extends ViatomEcgLogProfile = ViatomEcgLogProfile> = {
    readonly heartRate?: true;
    readonly events?: true;
    readonly profile?: true;
} & (P extends "er1-hr-3byte-v1" ? {
    readonly activity?: true;
} : {
    readonly activity?: never;
});
export interface ViatomEcgLogHeartRate {
    /** Native HR byte (ER1) or summary word (ER2),not a recomputed rate. */
    readonly values: Uint8Array | Uint16Array;
    readonly unit: "bpm";
    readonly validity: "not-specified";
    readonly clockBasis: "record-index";
    readonly recordIndices: Uint32Array;
}
type Keys<M> = {
    [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
type Data<K, P extends ViatomEcgLogProfile> = K extends "heartRate" ? Omit<ViatomEcgLogHeartRate, "values"> & {
    readonly values: P extends "er1-hr-3byte-v1" ? Uint8Array : Uint16Array;
} : K extends "events" ? HealthEventBatch<ViatomEcgLogReading<P>> : K extends "profile" ? ViatomEcgLogHeader<P> : ViatomEcgLogBlock<P>;
type Routes<M, P extends ViatomEcgLogProfile> = {
    readonly [K in Keys<M>]: PullRoute<ViatomEcgLogConnection<P>, ViatomEcgLogReading<P>> & {
        select(r: ViatomEcgLogReading<P>): Data<K, P> | undefined;
    };
};
/** Finite native HR/activity/analysis logs using canonical common getters,events and .api.connection().
 * Every row keeps source order and exact record-index clock;no inferred physiological validity or UTC.
 */
export declare function viatomEcgLogDevice<const M extends ViatomEcgLogMapping<P>, const P extends ViatomEcgLogProfile>(mapping: M & Record<Exclude<keyof M, keyof ViatomEcgLogMapping<P>>, never>, input: ViatomEcgLogDeviceOptions<P> & {
    readonly profile: P;
}): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, ViatomEcgLogConnection<P>, ViatomEcgLogReading<P>, Routes<M, P>>;
export {};
