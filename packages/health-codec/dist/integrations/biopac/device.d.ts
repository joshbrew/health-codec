import { type PullDeviceDefinition, type PullRoute } from "../../api/pull.js";
import { type BiopacChannel, type BiopacClient, type BiopacLatestValue, type BiopacReply } from "./types.js";
/** Host-declared sensor meaning. NDT channel numbers do not identify a sensor or physiological metric. */
export type BiopacMetric = "eeg" | "ecg" | "emg" | "eog" | "ppg" | "eda" | "respiration" | "heartRate" | "hrv" | "temperature" | "pressure" | "bloodPressure" | "oxygenSaturation";
export interface BiopacMappedChannel extends BiopacChannel {
    readonly label?: string;
    readonly unit?: string;
}
export type BiopacMapping = Partial<Record<BiopacMetric, readonly BiopacMappedChannel[]>>;
/** Latest native values, not waveform samples. No source clock, sample age or graph identity is supplied by this RPC. */
export interface BiopacSnapshot<Metric extends BiopacMetric = BiopacMetric> {
    readonly kind: "latest-values";
    readonly metric: Metric;
    readonly clock: "not-provided";
    readonly graphIdentity: "not-provided";
    readonly channels: readonly (BiopacLatestValue & {
        readonly label?: string;
        readonly unit?: string;
    })[];
}
type Reply = BiopacReply<readonly BiopacLatestValue[]>;
/** Optional/dynamic mappings cannot promise a getter that may be absent at runtime. */
type MappedMetric<M extends BiopacMapping> = {
    [K in keyof M & BiopacMetric]-?: undefined extends M[K] ? never : K;
}[keyof M & BiopacMetric];
export type BiopacSnapshotRoutes<M extends BiopacMapping, W extends boolean> = {
    readonly [K in MappedMetric<M>]: PullRoute<BiopacClient<W>, Reply> & {
        select(reply: Reply): BiopacSnapshot<K>;
    };
};
/** Common getters and .api.connection() share one exclusively owned client. Every read makes one aggregate RPC, paced by the client.
 * Host must configure channel tracking and acquisition in AcqKnowledge. Setup/disconnect never load templates, change settings,
 * toggle acquisition or set physical outputs. Closing this handle only closes its HTTP client. No idle/background polling.
 */
export declare function biopacSnapshotDevice<const M extends BiopacMapping, Input, const W extends boolean = false>(mapping: M, options: {
    readonly connect: (input: Input, signal: AbortSignal) => BiopacClient<W> | Promise<BiopacClient<W>>;
}): PullDeviceDefinition<Input, BiopacClient<W>, Reply, BiopacSnapshotRoutes<M, W>>;
/** Snapshots explicit host metric/channel selections;shared by snapshot and continuous handles. */
export declare function validateBiopacMapping(mapping: BiopacMapping): (readonly [string, Readonly<{
    type: import("./types.js").BiopacChannelType;
    index: number;
    label?: string | undefined;
    unit?: string | undefined;
}>[]])[];
export {};
