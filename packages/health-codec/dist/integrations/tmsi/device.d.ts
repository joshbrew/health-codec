import { type PullDeviceDefinition, type PullRoute } from "../../api/pull.js";
import { type TmsiConfig, type TmsiMetric, type TmsiDeviceOptions, type TmsiLslConnection, type TmsiReading, type TmsiSignal } from "./types.js";
type Selected<C extends TmsiConfig> = {
    [K in TmsiMetric]: C[K] extends readonly unknown[] ? K : never;
}[TmsiMetric];
export type TmsiRoutes<Config extends TmsiConfig, C> = {
    readonly [K in Selected<Config>]: PullRoute<C, TmsiReading> & {
        select(reading: TmsiReading): TmsiSignal<K>;
    };
};
/** Exact publisher contract with explicit physiological row assignments. Full metadata and unmapped/status/counter rows remain in raw.
 * Getters share one demand-driven inlet cursor. No status-bit/trigger, physical model, live/replay, clock-offset or unit inference.
 * The host connection's concrete native methods remain available on .api.connection(). */
export declare function tmsiLslDevice<const Config extends TmsiConfig, Input, C extends TmsiLslConnection>(input: Config, options: TmsiDeviceOptions<Input, C>): PullDeviceDefinition<Input, C, TmsiReading, TmsiRoutes<Config, C>>;
export {};
