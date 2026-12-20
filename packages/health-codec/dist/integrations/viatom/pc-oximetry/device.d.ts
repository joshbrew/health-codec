import { type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import type { PcOximetryOptions, PcOximetryConfiguration, PcOximetryConnection, PcOximetryReading, PcOximetryMetadata, PcOximetryParameters, PcOximetryWave } from "./types.js";
export interface PcOximetryMapping {
    readonly oxygenSaturation?: true;
    readonly heartRate?: true;
    readonly ppg?: true;
    readonly events?: true;
    readonly profile?: true;
}
export interface PcOximetrySignal<K extends "oxygenSaturation" | "heartRate"> {
    readonly values: K extends "oxygenSaturation" ? Uint8Array : Uint16Array;
    readonly invalid: Uint8Array;
    readonly outsideDocumentedRange: Uint8Array;
    readonly unit: K extends "oxygenSaturation" ? "%" : "bpm";
    /** All correlated perfusion/status/battery/native words retained with the selected quantity. */ readonly parameters: PcOximetryParameters;
    readonly clockBasis: "host-receipt";
    readonly documentedNominalRateHz: 1;
}
export interface PcOximetryPpg extends PcOximetryWave {
    readonly startIndex: number;
    readonly clockBasis: "host-retained-sample-index";
    readonly continuity: "not-established";
}
type Keys<M> = {
    [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
type Reading<P extends string, N extends string, F extends string> = PcOximetryReading<F> | {
    readonly kind: `${F}-profile`;
    readonly profile: PcOximetryMetadata<P, N, F>;
};
type Data<K, P extends string, N extends string, F extends string> = K extends "oxygenSaturation" | "heartRate" ? PcOximetrySignal<K> : K extends "ppg" ? PcOximetryPpg : K extends "events" ? HealthEventBatch<PcOximetryReading<F>> : PcOximetryMetadata<P, N, F>;
type Routes<M, P extends string, N extends string, F extends string> = {
    readonly [K in Keys<M>]: PullRoute<PcOximetryConnection<P, N, F>, Reading<P, N, F>> & {
        select(r: Reading<P, N, F>): Data<K, P, N, F> | undefined;
    };
};
/** Selected familiar SpO2/pulse/PPG/event/profile getters over one native FIFO. No replay,prefetch or hidden control loop.
 * Read events or one correlated parameter payload when multiple values must refer to the same native packet.
 */
export declare function pcOximetryDevice<const M extends PcOximetryMapping, P extends string, N extends string, F extends string>(mapping: M & Record<Exclude<keyof M, keyof PcOximetryMapping>, never>, input: PcOximetryOptions<P, N>, configuration: PcOximetryConfiguration<P, N, F>): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, PcOximetryConnection<P, N, F>, Reading<P, N, F>, Routes<M, P, N, F>>;
export {};
