import { healthGetters } from "./types.js";
import type { HealthMetric as CommonMetric, HealthOperationContext, HealthPayload } from "./types.js";
import { nativeHealthDevice } from "./native-health.js";
import type { createHealthConnect, createHealthKit } from "../local/health/client.js";
import type { HealthMetric, HealthHistoryPage, HealthProvider, HealthClientOptions, HistoryOptions } from "../local/health/types.js";
export type HealthStoreClient = ReturnType<typeof createHealthConnect> | ReturnType<typeof createHealthKit>;
export type HealthStoreProviderClient<P extends HealthProvider> = P extends "healthkit" ? ReturnType<typeof createHealthKit> : ReturnType<typeof createHealthConnect>;
export type HealthStoreProfileOptions<P extends HealthProvider = HealthProvider> = Omit<HealthClientOptions, "originAppIds"> & {
    readonly provider: P;
    readonly originAppIds: readonly string[];
};
export type HealthStoreRoutes = Partial<Record<Exclude<CommonMetric, "profile">, HealthMetric | readonly [HealthMetric, ...HealthMetric[]]>>;
type RouteMetric<V> = V extends HealthMetric ? V : V extends readonly HealthMetric[] ? V[number] : never;
type Unsupported = {
    readonly status: "unsupported";
    readonly source: HealthOperationContext["source"];
    readonly operation: string;
};
/** One bounded page. record selects only declared native types;first type is the default.
 * Exact units,record kinds,changes/cursors and native values survive;no physiological conversion. */
export type HealthStoreReader<V> = (query: Omit<HistoryOptions, "metric"> & (V extends HealthMetric ? {
    readonly record?: never;
} : {
    readonly record?: RouteMetric<V>;
}), context: HealthOperationContext) => Promise<HealthPayload<HealthHistoryPage<RouteMetric<V>>> | Unsupported>;
type Readers<R extends HealthStoreRoutes> = {
    readonly [K in keyof R as K extends CommonMetric ? (typeof healthGetters)[K] : never]: HealthStoreReader<R[K]>;
};
export type HealthStoreDefinition<C extends HealthStoreClient, M extends HealthMetric, R extends HealthStoreRoutes, P> = Readers<R> & {
    readonly id: string;
    readonly transport: "native";
    readonly api: C;
    readonly setup: (input: {
        readonly metrics?: readonly M[];
        readonly requestPermissions?: boolean;
    }, context: HealthOperationContext) => ReturnType<ReturnType<typeof nativeHealthDevice<C>>["setup"]>;
    readonly disconnect: () => void;
    /** Static route contract,not a permission grant or physical-device identity. Reads no records. */
    readonly getProfile: () => HealthPayload<P>;
};
/** Internal shared source-profile coordinator. Retains canonical pages/client by reference. */
export declare function healthStoreDevice<C extends HealthStoreClient, const M extends HealthMetric, const R extends HealthStoreRoutes, P>(client: C, options: {
    id: string;
    metrics: readonly M[];
    defaults: readonly M[];
    routes: R;
    profile: P;
}): HealthStoreDefinition<C, M, R, P>;
export declare function healthStoreFields(input: unknown, keys: readonly string[]): Record<string, unknown>;
export declare function healthStoreOptions(input: unknown, extra?: readonly string[]): HealthStoreProfileOptions & Record<string, unknown>;
export {};
