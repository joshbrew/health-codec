import { type PullRoute } from "../../api/pull.js";
import type { ClariusSidecarDeviceOptions, ClariusSidecarInput, ClariusSidecarKind, ClariusSidecarRecording, ClariusSidecarReading, ClariusSidecarMap, ClariusImuRecord } from "./sidecar-types.js";
type Metric<K> = K extends "metadata" ? "profile" : K extends "imu" ? "events" | "accelerometer" | "gyroscope" | "magnetometer" : "events";
type Data<K extends ClariusSidecarKind, M> = K extends "imu" ? M extends "accelerometer" | "gyroscope" | "magnetometer" ? ClariusImuRecord[M] : ClariusImuRecord : ClariusSidecarMap[K];
type Routes<K extends ClariusSidecarKind, P extends ClariusSidecarInput> = {
    readonly [M in Metric<K>]: PullRoute<ClariusSidecarRecording<K, P>, ClariusSidecarReading<K>> & {
        read(c: ClariusSidecarRecording<K, P>): Promise<ClariusSidecarReading<K>>;
        select(r: ClariusSidecarReading<K>): Data<K, M> | null;
    };
};
/** Native finite file workflow;one getter consumes one record. Use getEvents/native read to
 * retain correlated IMU axes/orientation/temperature in one sample. No cross-getter sample cache.
 * Metadata offers profile;IMU offers events/accelerometer/gyroscope/magnetometer;TGC offers events.
 * Native callbacks,source tools,headers and cleanup receipts remain on .api.connection(). */
export declare function clariusSidecarDevice<Input, const K extends ClariusSidecarKind, P extends ClariusSidecarInput = ClariusSidecarInput>(kind: K, input: ClariusSidecarDeviceOptions<Input, K, P>): import("../../api/pull.js").PullDeviceDefinition<Input, ClariusSidecarRecording<K, P>, ClariusSidecarReading<K>, Routes<K, P>>;
export {};
