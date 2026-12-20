import { type SourceIdentity } from "../../../core/index.js";
import { type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import type { ViatomCheckmeProSourceOptions, ViatomCheckmeProAcquisition } from "./native-types.js";
import type { ViatomCheckmeProLogKind, ViatomCheckmeProLogOptions, ViatomCheckmeProLog, ViatomCheckmeProLogHeader, ViatomCheckmeProLogBlock } from "./types.js";
export type ViatomCheckmeProLogDeviceOptions<K extends ViatomCheckmeProLogKind = ViatomCheckmeProLogKind> = ViatomCheckmeProLogOptions<K> & ViatomCheckmeProSourceOptions & {
    /** Default256,max4096 complete rows per shared cursor. */
    readonly batchRecords?: number;
};
type Metrics<K> = K extends "oximetry" | "daily-check" ? "heartRate" | "oxygenSaturation" : K extends "temperature" ? "temperature" : K extends "glucose" ? "glucose" : K extends "blood-pressure" ? "bloodPressure" | "heartRate" : K extends "pedometer" ? "steps" | "activity" : K extends "sleep" ? "sleep" : never;
export type ViatomCheckmeProLogMapping<K extends ViatomCheckmeProLogKind> = {
    readonly [R in "profile" | "events" | Metrics<K>]?: true;
};
export type ViatomCheckmeProLogReading<K extends ViatomCheckmeProLogKind = ViatomCheckmeProLogKind> = {
    readonly kind: "checkme-pro-log";
    readonly source: SourceIdentity;
    readonly metadata: ViatomCheckmeProLogHeader<K>;
    readonly block: ViatomCheckmeProLogBlock<K>;
} | {
    readonly kind: "checkme-pro-log-profile";
    readonly source: SourceIdentity;
    readonly metadata: ViatomCheckmeProLogHeader<K>;
};
export interface ViatomCheckmeProLogConnection<K extends ViatomCheckmeProLogKind = ViatomCheckmeProLogKind> extends ViatomCheckmeProLog<K> {
    /** Null for a host-loaded file;native route includes checked INFO,END and close receipts without a duplicate file copy. */
    acquisition(): ViatomCheckmeProAcquisition | null;
    read(): Promise<ViatomCheckmeProLogReading<K>>;
}
/** Common metric carries exact typed native rows and record clocks;no lossy universal schema or invented validity/units. */
export interface ViatomCheckmeProLogMetric<K extends ViatomCheckmeProLogKind, R> {
    readonly metric: R;
    readonly records: ViatomCheckmeProLogBlock<K>["records"];
    readonly recordIndices: Uint32Array;
    readonly clockBasis: "record-index";
    readonly validity: "not-specified";
}
type Keys<M> = {
    [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
type ProRoutes<M, K extends ViatomCheckmeProLogKind> = {
    readonly [R in Keys<M>]: PullRoute<ViatomCheckmeProLogConnection<K>, ViatomCheckmeProLogReading<K>> & {
        select(r: ViatomCheckmeProLogReading<K>): (R extends "profile" ? ViatomCheckmeProLogHeader<K> : R extends "events" ? HealthEventBatch<ViatomCheckmeProLogReading<K>> : ViatomCheckmeProLogMetric<K, R>) | undefined;
    };
};
/** Finite selected Pro list with familiar getters and native .api.connection() tools.
 * All non-profile routes share ONE exclusive cursor:use a stream/raw rows for multiple fields together,or a separate handle for independent passes.
 * getSleep returns summaries,not stages/point files;ECG indices expose events,not waveforms. App source.targetUserId never selects a device user.
 */
export declare function viatomCheckmeProLogDevice<const K extends ViatomCheckmeProLogKind, const M extends ViatomCheckmeProLogMapping<K>>(mapping: M & Record<Exclude<keyof M, keyof ViatomCheckmeProLogMapping<K>>, never>, input: ViatomCheckmeProLogDeviceOptions<K>): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, ViatomCheckmeProLogConnection<K>, ViatomCheckmeProLogReading<K>, ProRoutes<M, K>>;
export {};
