import { type PullDeviceDefinition, type PullRoute } from "../../api/pull.js";
import type { HealthEventBatch } from "../../api/types.js";
import { type PhidgetKind, type PhidgetSdk, type PhidgetOptions, type PhidgetSession, type PhidgetMapping, type PhidgetBatch, type PhidgetScalarSignal, type PhidgetMotionSignal, type PhidgetMetadata } from "./types.js";
type Keys<M> = {
    [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
export type PhidgetData<K> = K extends "profile" ? PhidgetMetadata : K extends "activity" ? PhidgetBatch : K extends "events" ? HealthEventBatch<PhidgetBatch> : K extends "accelerometer" | "gyroscope" | "magnetometer" ? PhidgetMotionSignal : PhidgetScalarSignal;
export type PhidgetRoutes<M, K extends PhidgetKind, S extends PhidgetSdk<K>> = {
    readonly [P in Keys<M>]: PullRoute<PhidgetSession<K, S>, PhidgetBatch> & {
        select(r: PhidgetBatch): PhidgetData<P> | undefined;
    };
};
/** One canonical device factory for nine read-only sensor channel families. SDK/native API is preserved;electrical-to-physical assignments require explicit calibration. */
export declare function phidgetDevice<const K extends PhidgetKind, const M extends PhidgetMapping, S extends PhidgetSdk<K>>(kind: K, mapping: M, input: Omit<PhidgetOptions<K, S>, "signal">): PullDeviceDefinition<Record<string, never>, PhidgetSession<K, S>, PhidgetBatch, PhidgetRoutes<M, K, S>>;
export {};
