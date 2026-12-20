import { type PullRoute, type PullDeviceDefinition } from "../../api/pull.js";
import type { HealthEventBatch } from "../../api/types.js";
import { type MetaWearOptions, type MetaWearConnection, type MetaWearReading, type MetaWearVector, type MetaWearFusion, type MetaWearTemperature } from "./types.js";
export interface MetaWearMapping {
    readonly accelerometer?: true;
    readonly gyroscope?: true;
    readonly magnetometer?: true;
    readonly activity?: true;
    readonly events?: true;
    readonly temperature?: number;
}
type Keys<M> = {
    [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
export type MetaWearData<K> = K extends "events" ? HealthEventBatch<MetaWearReading> : K extends "activity" ? MetaWearFusion : K extends "temperature" ? MetaWearTemperature : K extends "accelerometer" | "gyroscope" | "magnetometer" ? MetaWearVector & {
    readonly sensor: K;
    readonly unit: K extends "accelerometer" ? "g" : K extends "gyroscope" ? "deg/s" : "uT";
} : never;
export type MetaWearRoutes<M extends MetaWearMapping> = {
    readonly [K in Keys<M>]: PullRoute<MetaWearConnection, MetaWearReading> & {
        select(r: MetaWearReading, c: MetaWearConnection): MetaWearData<K> | undefined;
    };
};
/** Configured streaming getters and explicit channel-temperature transactions. One common consumer;raw acquisition and firmware fusion are separate plans. Battery/native controls stay on .api.connection(). */
export declare function metaWearDevice<const M extends MetaWearMapping>(mapping: M, input: Omit<MetaWearOptions, "signal">): PullDeviceDefinition<Record<string, never>, MetaWearConnection, MetaWearReading, MetaWearRoutes<M>>;
export {};
