import { type PullDeviceDefinition } from "../../api/pull.js";
import type { HealthEventBatch } from "../../api/types.js";
import { mvnMetrics, type MvnMetric, type MvnOptions, type MvnReading, type MvnConnection, type MvnVector3, type MvnDataMap } from "./types.js";
export interface MvnMotion {
    readonly segmentId: number;
    readonly values: MvnVector3;
    readonly finite: boolean;
    /** Selected native values;old PDF/new manual disagree on units. No implicit SI/radian calibration. */
    readonly unit: "native-unspecified";
    readonly frame: "segment-global" | "sensor-local";
}
export interface MvnMotionBatch {
    readonly readings: readonly MvnMotion[];
    readonly clock: MvnReading["clock"];
    readonly clockId: string;
    readonly timeCodeMs: number;
    readonly sampleCounter: number;
    readonly fragmentIndex: number;
    readonly lastFragment: boolean;
    readonly completeness: "datagram-only";
}
type Activity = MvnDataMap[Exclude<keyof MvnDataMap, "12" | "13" | "25">];
type Profile = MvnDataMap["12" | "13"];
export type MvnMetricData<M extends MvnMetric> = M extends "activity" ? Activity : M extends "profile" ? Profile : M extends "events" ? HealthEventBatch<MvnReading> : MvnMotionBatch;
export type MvnRoutes<M extends readonly MvnMetric[]> = {
    readonly [K in M[number]]: {
        read(c: MvnConnection): Promise<MvnReading>;
        select(r: MvnReading, c: MvnConnection): MvnMetricData<K> | undefined;
    };
};
/** Familiar selected getters over one passive MVN feed. activity exposes the complete typed native pose/kinematics fragment;profile retains native metadata/scaling subsets.
 * .api.connection().read() exposes all characters/unknown types. Getters share one exclusive cursor;no unseen frame assembly or cross-kind synchronization.
 */
export declare function mvnDevice<const M extends readonly MvnMetric[] = typeof mvnMetrics>(input: Omit<MvnOptions, "signal"> & {
    readonly metrics?: M;
}): PullDeviceDefinition<Record<string, never>, MvnConnection, MvnReading, MvnRoutes<M>>;
export {};
