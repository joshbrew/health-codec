import { type PullRoute, type PullDeviceDefinition } from "../../api/pull.js";
import { type NoraxonOpenOptions, type NoraxonConnection, type NoraxonReading, type NoraxonMapping, type NoraxonMetric, type NoraxonChannel } from "./types.js";
/** Attach to an existing MR v1 measurement. Setup reads headers and, only when explicitly selected, enables all stream channels.
 * One caller drives pulls, refreshes and pacing; no timer/ring remains while idle. Close aborts HTTP only; never disables channels/stops MR. */
export declare function openNoraxon(options: NoraxonOpenOptions): Promise<NoraxonConnection>;
export interface NoraxonWaveform<M extends NoraxonMetric = NoraxonMetric> {
    readonly metric: M;
    readonly source: NoraxonReading["source"];
    readonly sequence: number;
    readonly channels: readonly NoraxonChannel[];
}
type Keys<M extends NoraxonMapping> = {
    [K in keyof M & NoraxonMetric]-?: undefined extends M[K] ? never : K;
}[keyof M & NoraxonMetric];
export type NoraxonRoutes<M extends NoraxonMapping> = {
    readonly [K in Keys<M>]: PullRoute<NoraxonConnection, NoraxonReading> & {
        select(reading: NoraxonReading): NoraxonWaveform<K> | undefined;
    };
};
/** Host-pinned transport/ownership/schema. Remote setup cannot retarget MR, enable controls or change mappings.
 * Familiar getters are generated only for explicit metric keys; per-channel native units, vector order, indices and clocks remain visible. */
export declare function noraxonDevice<const M extends NoraxonMapping>(mapping: M, options: NoraxonOpenOptions): PullDeviceDefinition<Record<string, never>, NoraxonConnection, NoraxonReading, NoraxonRoutes<M>>;
export {};
