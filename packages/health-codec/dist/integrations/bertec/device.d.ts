import { type PullDeviceDefinition, type PullRoute } from "../../api/pull.js";
import type { HealthEventBatch } from "../../api/types.js";
import { type BertecConnection, type BertecSourceOptions, type BertecMapping, type BertecReading, type BertecBatch, type BertecMetadata, type BertecSignal } from "./types.js";
type Keys<M> = {
    [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
export type BertecData<K> = K extends "force" | "torque" ? BertecSignal : K extends "profile" ? BertecMetadata : K extends "events" ? HealthEventBatch<BertecReading> : BertecBatch;
export type BertecRoutes<M extends BertecMapping, C> = {
    readonly [K in Keys<M>]: PullRoute<C, BertecReading> & {
        select(r: BertecReading): BertecData<K> | undefined;
    };
};
/** Generic force/torque require explicit serial/channel/unit bindings;full activity preserves every SDK-defined channel and all clocks. Single common demand cursor. */
export declare function bertecSourceDevice<const M extends BertecMapping, C extends BertecConnection>(mapping: M, input: BertecSourceOptions<C>): PullDeviceDefinition<Record<string, never>, C, BertecReading, BertecRoutes<M, C>>;
export {};
