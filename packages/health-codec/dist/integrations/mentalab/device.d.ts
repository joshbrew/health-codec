import { type PullDeviceDefinition, type PullRoute } from "../../api/pull.js";
import type { HealthEventBatch } from "../../api/types.js";
import { type MentalabConfig, type MentalabExgConfig, type MentalabOrientationConfig, type MentalabMarkersConfig, type MentalabDeviceOptions, type MentalabLslConnection, type MentalabReading, type MentalabSignal, type MentalabMotion, type MentalabMarkerRaw } from "./types.js";
import { mentalabMetrics } from "./metadata.js";
type Route<C, R, Data> = PullRoute<C, R> & {
    select(reading: R): Data;
};
export type MentalabRoutes<Config extends MentalabConfig, C> = Config extends MentalabMarkersConfig ? {
    readonly events: Route<C, MentalabReading<Config>, HealthEventBatch<MentalabMarkerRaw>>;
} : Config extends MentalabOrientationConfig ? {
    readonly accelerometer: Route<C, MentalabReading<Config>, MentalabMotion<"accelerometer", Config["channelCount"]>>;
    readonly gyroscope: Route<C, MentalabReading<Config>, MentalabMotion<"gyroscope", Config["channelCount"]>>;
    readonly magnetometer: Route<C, MentalabReading<Config>, MentalabMotion<"magnetometer", Config["channelCount"]>>;
} : Config extends MentalabExgConfig ? {
    readonly [M in (typeof mentalabMetrics)[number] as Config extends Record<M, readonly number[]> ? M : never]: Route<C, MentalabReading<Config>, MentalabSignal<M>>;
} : never;
/** One exact outlet per handle. Getters share one exclusive demand-driven cursor; raw always retains every native row.
 * ExG assignment is host-owned. Motion units remain mg/mdps/mgauss; all publisher marker strings are preserved, including repeats.
 * Existing liblsl/gateway backend only. No native dependency import, clock correction, sample fusion or publisher lifecycle is hidden here. */
export declare function mentalabLslDevice<const Config extends MentalabConfig, Input, C extends MentalabLslConnection>(input: Config, options: MentalabDeviceOptions<Input, C>): PullDeviceDefinition<Input, C, MentalabReading<Config>, MentalabRoutes<Config, C>>;
export {};
