import { type PullRoute, type PullDeviceDefinition } from "../../api/pull.js";
import type { HealthEventBatch } from "../../api/types.js";
import { type MovisensMapping, type MovisensMetricKeys, type MovisensOptions, type MovisensConnection, type MovisensReading, type MovisensKey, type MovisensDecoded } from "./types.js";
type Keys<M extends MovisensMapping> = {
    [K in keyof M & keyof MovisensMetricKeys]-?: undefined extends M[K] ? never : K;
}[keyof M & keyof MovisensMetricKeys];
type Selected<T> = T extends readonly (infer K)[] ? Extract<K, MovisensKey> : Extract<T, MovisensKey>;
export type MovisensRoutes<M extends MovisensMapping, C> = {
    readonly [K in Keys<M>]: PullRoute<C, MovisensReading> & {
        select(r: MovisensReading): K extends "events" ? HealthEventBatch<MovisensReading<"tapMarker">> | undefined : MovisensDecoded<Selected<M[K]>> | undefined;
    };
};
/** Fixed union of native subscriptions for the entire session. Familiar getters share one queue;native tools stay on .api.connection(). */
export declare function movisensDevice<const M extends MovisensMapping, const W extends boolean = false>(mapping: M, options: Omit<MovisensOptions<W>, "subscriptions" | "signal">): PullDeviceDefinition<Record<string, never>, MovisensConnection<W>, MovisensReading, MovisensRoutes<M, MovisensConnection<W>>>;
export {};
