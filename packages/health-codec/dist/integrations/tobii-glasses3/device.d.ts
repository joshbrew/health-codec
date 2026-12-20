import { type CallbackDeviceDefinition, type LocalRoute } from "../../api/callback.js";
import type { HealthEventBatch } from "../../api/types.js";
import { type Glasses3Metric, type Glasses3DeviceConfig, type Glasses3Connection, type Glasses3Reading, type Glasses3GazeData, type Glasses3Vector3 } from "./types.js";
declare const allMetrics: readonly ["gaze", "pupil", "accelerometer", "gyroscope", "magnetometer", "events"];
type Shared = Pick<Glasses3Reading, "source" | "sequence" | "timestamp" | "clockId" | "metadata">;
export type Glasses3Gaze = Shared & Glasses3GazeData;
export type Glasses3Pupil = Shared & {
    readonly left: number | null | undefined;
    readonly right: number | null | undefined;
    readonly unit: "unknown";
};
export type Glasses3Motion<M extends "accelerometer" | "gyroscope" | "magnetometer"> = Shared & {
    readonly kind: M;
    readonly values: Glasses3Vector3 | null;
    readonly unit: "unknown";
    readonly coordinateFrame: "native-unmodified";
};
type Data<M> = M extends "gaze" ? Glasses3Gaze : M extends "pupil" ? Glasses3Pupil : M extends "events" ? HealthEventBatch<Glasses3Reading> : M extends "accelerometer" | "gyroscope" | "magnetometer" ? Glasses3Motion<M> : never;
export type Glasses3Routes<M extends readonly Glasses3Metric[]> = {
    readonly [K in M[number]]: LocalRoute<Glasses3Connection, Glasses3Reading> & {
        select(r: Glasses3Reading): Data<K> | undefined;
    };
};
/** Explicit device setup and familiar typed getters. Only the selected getter's native signals and5s keepalive run.
 * Gaze/pupil share a source;each getter reads a new native signal. Raw retains all eyes/axes/extensions and original timestamps.
 * Full typed native RPC/recording/network/WebRTC controls live at .api.connection().client;none run implicitly. */
export declare function glasses3Device<const M extends readonly Glasses3Metric[] = typeof allMetrics>(input: Glasses3DeviceConfig & {
    readonly metrics?: M;
}): CallbackDeviceDefinition<Record<string, never>, Glasses3Connection, Glasses3Reading, Glasses3Routes<M>>;
export {};
