import { type NotificationSourceOptions, type NotificationConnection } from "../../api/notification.js";
import { type BrainAliveOptions, type BrainAliveReading } from "./codec.js";
/** Common EEG/motion/events over host-owned BA_FLEX notifications. Connect/start/stop remain the host's concrete typed native tools. */
export declare function brainAliveDevice<Input, C extends NotificationConnection>(options: BrainAliveOptions & NotificationSourceOptions<Input, C>): import("../../api/callback.js").CallbackDeviceDefinition<Input, C, BrainAliveReading, import("../../api/notification.js").NotificationRoutes<C, BrainAliveReading, {
    eeg: (r: BrainAliveReading) => {
        readonly layout: "sample-major";
        readonly channels: 8;
        readonly sampleCount: 5;
        readonly counts: Int32Array;
        readonly nominalMicrovolts: Float64Array | undefined;
    } | undefined;
    accelerometer: (r: BrainAliveReading) => {
        readonly layout: "sample-major";
        readonly channels: 3;
        readonly sampleCount: 5;
        readonly counts: Int16Array;
        readonly unit: "unknown";
    } | undefined;
    gyroscope: (r: BrainAliveReading) => {
        readonly layout: "sample-major";
        readonly channels: 3;
        readonly sampleCount: 5;
        readonly counts: Int16Array;
        readonly unit: "unknown";
    } | undefined;
    events: (r: BrainAliveReading) => BrainAliveReading;
}, undefined>>;
