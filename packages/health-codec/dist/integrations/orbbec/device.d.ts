import { type PullRoute } from "../../api/pull.js";
import { type OrbbecSelection, type OrbbecConnection, type OrbbecDescriptor, type OrbbecBatch, type OrbbecRecord } from "./types.js";
type Metric<S extends readonly OrbbecSelection[]> = "profile" | "events" | (Extract<S[number]["stream"], "depth"> extends never ? never : "imaging") | (Extract<S[number]["stream"], "color" | "colorLeft" | "colorRight" | "infrared" | "infraredLeft" | "infraredRight"> extends never ? never : "video") | (Extract<S[number]["stream"], "accel"> extends never ? never : "accelerometer") | (Extract<S[number]["stream"], "gyro"> extends never ? never : "gyroscope");
type Reading = OrbbecBatch | {
    readonly profile: OrbbecDescriptor;
};
type Selected<K> = K extends "profile" ? OrbbecDescriptor : OrbbecBatch<Extract<OrbbecRecord, K extends "events" ? {
    kind: "state" | "playback";
} : K extends "imaging" ? {
    stream: "depth";
} : K extends "accelerometer" ? {
    stream: "accel";
} : K extends "gyroscope" ? {
    stream: "gyro";
} : {
    kind: "video";
    stream: "color" | "colorLeft" | "colorRight" | "infrared" | "infraredLeft" | "infraredRight";
}>>;
export type OrbbecRoutes<S extends readonly OrbbecSelection[], C> = {
    readonly [K in Metric<S>]: PullRoute<C, Reading> & {
        select(r: Reading): Selected<K> | undefined;
    };
};
/** One ordered exclusive cursor for mixed native records. No prefetch,unit conversion,syncer or replay cache.
 * Byte payloads are borrowed immutable owned buffers;raw retains nonmatching frames/notifications from a delivered batch.
 */
export declare function orbbecSourceDevice<const S extends readonly OrbbecSelection[], C extends OrbbecConnection>(options: {
    readonly source: C["source"];
    readonly serial: string;
    readonly streams: S;
    readonly connect: (signal: AbortSignal) => C | Promise<C>;
}): import("../../api/pull.js").PullDeviceDefinition<Record<string, never>, C, Reading, OrbbecRoutes<S, C>>;
export {};
