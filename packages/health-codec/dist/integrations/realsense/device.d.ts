import { type PullRoute } from "../../api/pull.js";
import { type RealSenseSelection, type RealSenseConnection, type RealSenseDescriptor, type RealSenseBatch, type RealSenseRecord } from "./types.js";
type Metric<S extends readonly RealSenseSelection[]> = "profile" | "events" | (Extract<S[number]["stream"], "depth"> extends never ? never : "imaging") | (Extract<S[number]["stream"], "color" | "infrared"> extends never ? never : "video") | (Extract<S[number]["stream"], "accel"> extends never ? never : "accelerometer") | (Extract<S[number]["stream"], "gyro"> extends never ? never : "gyroscope");
type Reading = RealSenseBatch | {
    readonly profile: RealSenseDescriptor;
};
type Selected<K> = K extends "profile" ? RealSenseDescriptor : RealSenseBatch<Extract<RealSenseRecord, K extends "events" ? {
    kind: "notification";
} : K extends "imaging" ? {
    stream: "depth";
} : K extends "accelerometer" ? {
    stream: "accel";
} : K extends "gyroscope" ? {
    stream: "gyro";
} : {
    kind: "video";
    stream: "color" | "infrared";
}>>;
export type RealSenseRoutes<S extends readonly RealSenseSelection[], C> = {
    readonly [K in Metric<S>]: PullRoute<C, Reading> & {
        select(r: Reading): Selected<K> | undefined;
    };
};
/** One ordered exclusive cursor for mixed native records. No prefetch,unit conversion,syncer or replay cache.
 * Byte payloads are borrowed immutable owned buffers;raw retains nonmatching frames/notifications from a delivered batch.
 */
export declare function realSenseSourceDevice<const S extends readonly RealSenseSelection[], C extends RealSenseConnection>(options: {
    readonly source: C["source"];
    readonly serial: string;
    readonly streams: S;
    readonly connect: (signal: AbortSignal) => C | Promise<C>;
}): import("../../api/pull.js").PullDeviceDefinition<Record<string, never>, C, Reading, RealSenseRoutes<S, C>>;
export {};
