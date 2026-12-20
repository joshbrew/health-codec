import { type PullRoute } from "../../api/pull.js";
import type { HealthEventBatch } from "../../api/types.js";
import { type SenselOptions, type SenselMapping, type SenselConnection, type SenselReading, type SenselMetadata, type SenselForce, type SenselAcceleration, type SenselFrame } from "./types.js";
type Keys<M> = {
    [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
export type SenselData<K> = K extends "force" ? SenselForce : K extends "accelerometer" ? SenselAcceleration : K extends "events" ? HealthEventBatch<SenselReading> : K extends "profile" ? SenselMetadata : SenselFrame;
export type SenselRoutes<M> = {
    readonly [K in Keys<M>]: PullRoute<SenselConnection, SenselReading> & {
        select(r: SenselReading): SenselData<K>;
    };
};
/** Device-native force image/contact data and acceleration counts. No kPa getter is fabricated from the force grid. */
export declare function senselDevice<const M extends SenselMapping>(mapping: M, input: Omit<SenselOptions, "signal">): import("../../api/pull.js").PullDeviceDefinition<Record<string, never>, SenselConnection, SenselReading, SenselRoutes<M>>;
export {};
