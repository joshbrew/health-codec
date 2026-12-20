import { type NotificationSourceOptions, type NotificationConnection } from "../../api/notification.js";
import { type AavaaV3Options, type AavaaV3Notification } from "./codec.js";
export type AavaaV3Metric = "eeg" | "emg" | "ecg" | "eog";
/** One host-verified electrical role, plus complete notification events. Same analog rows are not asserted to be four distinct modalities.
 * Supply only normal signal-mode notifications; status/impedance controls belong to the concrete native host API.
 */
export declare function aavaaV3Device<const Metric extends AavaaV3Metric, Input, C extends NotificationConnection>(metric: Metric, options: AavaaV3Options & NotificationSourceOptions<Input, C>): import("../../api/callback.js").CallbackDeviceDefinition<Input, C, AavaaV3Notification, import("../../api/notification.js").NotificationRoutes<C, AavaaV3Notification, { [K in Metric]: (r: AavaaV3Notification) => {
    readonly layout: "sample-major";
    readonly sampleCount: number;
    readonly channels: 8;
    readonly values: Float32Array;
    readonly unit: "unknown";
    readonly nominalMicrovolts: Float64Array | undefined;
} | undefined; } & {
    events: (r: AavaaV3Notification) => AavaaV3Notification;
}, Readonly<{
    pendingBytes: number;
    failed: boolean;
    notifications: number;
    frames: number;
}>>>;
