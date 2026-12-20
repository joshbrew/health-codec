import { type PullRoute } from "../../../api/pull.js";
import { type SourceIdentity } from "../../../core/index.js";
import type { ViatomVentilatorDeviceOptions, ViatomVentilatorModel, ViatomVentilatorMetadata } from "./types.js";
import type { ViatomVentilatorStatistics, ViatomVentilatorFileOptions, ViatomVentilatorFileDownload, ViatomVentilatorStatisticsMetric } from "./record-types.js";
export type ViatomVentilatorStatisticsDeviceOptions<M extends ViatomVentilatorModel = ViatomVentilatorModel> = {
    readonly maxBytes?: number;
} & ({
    readonly bytes: Uint8Array;
    readonly source: SourceIdentity;
    readonly native?: never;
} | {
    readonly bytes?: never;
    readonly source?: never;
    readonly native: ViatomVentilatorDeviceOptions<M> & {
        readonly fileName: string;
        readonly download?: Omit<ViatomVentilatorFileOptions, "signal" | "maxBytes">;
    };
});
export interface ViatomVentilatorStatisticsAcquisition<M extends ViatomVentilatorModel = ViatomVentilatorModel> {
    readonly metadata: ViatomVentilatorMetadata<M>;
    readonly download: ViatomVentilatorFileDownload;
    readonly close: {
        readonly forced: boolean;
        readonly linkClosed: boolean;
        readonly nativeAcquisitionStopped: false;
    };
}
export interface ViatomVentilatorStatisticsConnection<M extends ViatomVentilatorModel = ViatomVentilatorModel> {
    readonly closed: boolean;
    /** Complete fixed314 aggregate data, not a waveform. */ readonly data: ViatomVentilatorStatistics;
    readonly acquisition: ViatomVentilatorStatisticsAcquisition<M> | null;
    close(): Promise<void>;
}
export interface ViatomVentilatorAggregateMetric {
    /** One manufacturer report slot, not five time samples. */ readonly values: Float64Array;
    readonly unit: "bpm" | "%";
    readonly representation: "aggregate-report-slot";
    readonly clockBasis: "aggregate-no-timeline";
    readonly sourceField: "hr" | "spo2";
    readonly metric: ViatomVentilatorStatisticsMetric<false>;
}
type Mapping = {
    readonly respiration?: true;
    readonly heartRate?: true;
    readonly oxygenSaturation?: true;
    readonly profile?: true;
};
type Keys<S> = {
    [K in keyof S]-?: undefined extends S[K] ? never : K;
}[keyof S];
interface Reading {
    readonly source: SourceIdentity;
    readonly data: ViatomVentilatorStatistics;
    readonly done: true;
}
type Routes<S, M extends ViatomVentilatorModel> = {
    readonly [K in Keys<S>]: PullRoute<ViatomVentilatorStatisticsConnection<M>, Reading> & {
        select(r: Reading): K extends "heartRate" | "oxygenSaturation" ? ViatomVentilatorAggregateMetric : ViatomVentilatorStatistics;
    };
};
/** One finite summary per selected getter: saved bytes or one native transfer with acknowledged END and clean close before exposure. No repeated downloads, inferred waveform cadence or index-to-time mapping. */
export declare function viatomVentilatorStatisticsDevice<const S extends Mapping, const M extends ViatomVentilatorModel>(mapping: S & Record<Exclude<keyof S, keyof Mapping>, never>, input: ViatomVentilatorStatisticsDeviceOptions<M>): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, ViatomVentilatorStatisticsConnection<M>, Reading, Routes<S, M>>;
export {};
