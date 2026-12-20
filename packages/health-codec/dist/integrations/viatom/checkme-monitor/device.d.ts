import { type CheckmeStreamMapping } from "../checkme/stream-device.js";
import type { ViatomCheckmeMonitorOptions } from "./types.js";
/** Monitor25Hz getters/native tools over the shared43-byte projection;raw HR and pulse remain distinct. */
export declare function viatomCheckmeMonitorDevice<const M extends CheckmeStreamMapping>(mapping: M & Record<Exclude<keyof M, keyof CheckmeStreamMapping>, never>, input: Omit<ViatomCheckmeMonitorOptions, "signal">): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, import("./types.js").ViatomCheckmeMonitorConnection, import("./types.js").ViatomCheckmeMonitorReading | {
    readonly kind: "checkme-monitor-profile";
    readonly metadata: import("./types.js").ViatomCheckmeMonitorMetadata;
}, { readonly [K in (M & Record<Exclude<keyof M, keyof CheckmeStreamMapping>, never> extends infer T ? { [K in keyof T]-?: undefined extends T[K] ? never : K; } : never)[keyof M | Exclude<keyof M, keyof CheckmeStreamMapping>]]: import("../../../api/pull.js").PullRoute<import("./types.js").ViatomCheckmeMonitorConnection, import("./types.js").ViatomCheckmeMonitorReading | {
    readonly kind: "checkme-monitor-profile";
    readonly metadata: import("./types.js").ViatomCheckmeMonitorMetadata;
}> & {
    select(r: import("./types.js").ViatomCheckmeMonitorReading | {
        readonly kind: "checkme-monitor-profile";
        readonly metadata: import("./types.js").ViatomCheckmeMonitorMetadata;
    }): (K extends "ecg" ? {
        readonly values: Int16Array;
        readonly millivolts: Float64Array | null;
        readonly calibration: import("./types.js").ViatomCheckmeMonitorCalibration;
        readonly raw: Uint8Array;
        readonly unit: "native-count";
        readonly sampleRateHz: 25;
        readonly clockBasis: "sample-index-within-frame";
    } : K extends "ppg" ? {
        readonly values: Uint16Array;
        readonly raw: Uint8Array;
        readonly unit: "native-count";
        readonly sampleRateHz: 25;
        readonly clockBasis: "sample-index-within-frame";
    } : K extends "profile" ? import("./types.js").ViatomCheckmeMonitorMetadata : K extends "events" ? import("../../../api/types.js").HealthEventBatch<import("./types.js").ViatomCheckmeMonitorReading> : {
        readonly values: K extends "heartRate" ? Uint16Array<ArrayBufferLike> : Uint8Array<ArrayBufferLike>;
        readonly unit: K extends "heartRate" ? "bpm" : "%";
        readonly validity: "not-specified";
        readonly clockBasis: "host-receipt";
    }) | undefined;
}; }>;
