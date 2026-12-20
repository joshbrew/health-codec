import { type PullRoute, type PullDeviceDefinition } from "../../api/pull.js";
import type { HealthEventBatch } from "../../api/types.js";
import { type GoDirectOptions, type GoDirectConnection, type GoDirectReading, type GoDirectSensorInfo } from "./types.js";
export type GoDirectMetric = "ecg" | "emg" | "ppg" | "heartRate" | "eda" | "respiration" | "temperature" | "pressure" | "accelerometer" | "gyroscope" | "magnetometer" | "activity" | "power" | "speed";
export type GoDirectMapping = {
    readonly [K in GoDirectMetric]?: number | readonly number[];
} & {
    readonly events?: true;
};
type Keys<M> = {
    [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
type Channel<T> = T extends readonly (infer N)[] ? Extract<N, number> : Extract<T, number>;
/** Selected native channels with source units,full descriptors and exact wire samples;requested period is not an asserted acquisition clock. */
export interface GoDirectSignal<N extends number = number> {
    readonly channels: readonly {
        readonly channel: N;
        readonly sensor: GoDirectSensorInfo;
        readonly values: Float32Array | Int32Array;
    }[];
    readonly rowCount: number;
    readonly measurementType: 6 | 7 | 8 | 9 | 10 | 11;
    readonly requestedPeriodUs: number;
    readonly clock: {
        readonly kind: "unspecified";
    };
}
export type GoDirectRoutes<M extends GoDirectMapping> = {
    readonly [K in Keys<M>]: PullRoute<GoDirectConnection, GoDirectReading> & {
        select(r: GoDirectReading, c: GoDirectConnection): K extends "events" ? HealthEventBatch<GoDirectReading> | undefined : GoDirectSignal<Channel<M[K]>> | undefined;
    };
};
/** Host maps verified channel numbers to familiar getters. Setup discovers,validates,sets one explicit period and starts the union once. Native tools remain .api.connection(). */
export declare function goDirectDevice<const M extends GoDirectMapping>(mapping: M, input: Omit<GoDirectOptions, "acquisition" | "signal"> & {
    readonly periodUs: number;
}): PullDeviceDefinition<Record<string, never>, GoDirectConnection, GoDirectReading, GoDirectRoutes<M>>;
export {};
