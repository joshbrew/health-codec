import { type PullDeviceDefinition } from "../../api/pull.js";
import type { HealthEventBatch } from "../../api/types.js";
import { type ViconChannel, type ViconChannels, type ViconMetric, type ViconAnyMetric, type ViconOscOptions, type ViconConnection, type ViconReading, type ViconMotionRecord, type ViconDeviceSamples, type ViconFrame } from "./types.js";
export interface ViconActivity {
    readonly frame: ViconFrame;
    readonly records: readonly ViconMotionRecord[];
    readonly completeness: "datagram-only";
}
export interface ViconSignalBatch {
    readonly frame: ViconFrame;
    readonly channels: readonly ViconDeviceSamples[];
    readonly clockId: string;
    readonly completeness: "datagram-only";
}
export type ViconMetricData<M extends ViconAnyMetric> = M extends "activity" ? ViconActivity : M extends "events" ? HealthEventBatch<ViconReading> : ViconSignalBatch;
export type ViconRoutes<M extends readonly ViconAnyMetric[]> = {
    readonly [K in M[number]]: {
        read(c: ViconConnection): Promise<ViconReading>;
        select(r: ViconReading): ViconMetricData<K> | undefined;
    };
};
/** Build a literal native device address. No wildcard matching,URL decoding,case folding or sensor inference. */
export declare function viconDeviceAddress(c: ViconChannel): string;
/** Few-line Tracker setup with exact channel bindings. Only selected getters exist;native tools live exclusively on .api.
 * activity contains native pose/marker/centroid records;other sensors require explicit device/output/component declarations. Raw retains the entire original bundle.
 */
export declare function viconOscDevice<const C extends ViconChannels = {}, const M extends readonly ViconMetric<C>[] = readonly ViconMetric<C>[]>(input: Omit<ViconOscOptions, "signal"> & {
    readonly channels?: C;
    readonly metrics?: M;
}): PullDeviceDefinition<Record<string, never>, ViconConnection, ViconReading, ViconRoutes<M>>;
