import { type CheckmeStreamMapping } from "../checkme/stream-device.js";
import type { ViatomCheckmeProLiveOptions } from "./live-types.js";
/** Passive Pro live ECG125Hz/pulse/vital/event getters. Each consumes one shared exclusive stream cursor;profile reads never consume. */
export declare function viatomCheckmeProLiveDevice<const M extends CheckmeStreamMapping>(mapping: M & Record<Exclude<keyof M, keyof CheckmeStreamMapping>, never>, input: Omit<ViatomCheckmeProLiveOptions, "signal">): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, import("./live-types.js").ViatomCheckmeProLiveConnection, import("./live-types.js").ViatomCheckmeProLiveReading | {
    readonly kind: "checkme-pro-live-profile";
    readonly metadata: import("./live-types.js").ViatomCheckmeProLiveMetadata;
}, { readonly [K in (M & Record<Exclude<keyof M, keyof CheckmeStreamMapping>, never> extends infer T ? { [K in keyof T]-?: undefined extends T[K] ? never : K; } : never)[keyof M | Exclude<keyof M, keyof CheckmeStreamMapping>]]: import("../../../api/pull.js").PullRoute<import("./live-types.js").ViatomCheckmeProLiveConnection, import("./live-types.js").ViatomCheckmeProLiveReading | {
    readonly kind: "checkme-pro-live-profile";
    readonly metadata: import("./live-types.js").ViatomCheckmeProLiveMetadata;
}> & {
    select(r: import("./live-types.js").ViatomCheckmeProLiveReading | {
        readonly kind: "checkme-pro-live-profile";
        readonly metadata: import("./live-types.js").ViatomCheckmeProLiveMetadata;
    }): (K extends "ecg" ? {
        readonly values: Int16Array;
        readonly raw: Uint8Array;
        readonly millivolts: Float64Array | null;
        readonly calibration: import("./live-types.js").ViatomCheckmeProLiveCalibration;
        readonly unit: "native-count";
        readonly sampleRateHz: 125;
        readonly clockBasis: "sample-index-within-frame";
    } : K extends "ppg" ? {
        readonly values: Uint16Array;
        readonly raw: Uint8Array;
        readonly unit: "native-count";
        readonly sampleRateHz: null;
        readonly clockBasis: "sample-index-within-frame";
    } : K extends "profile" ? import("./live-types.js").ViatomCheckmeProLiveMetadata : K extends "events" ? import("../../../api/types.js").HealthEventBatch<import("./live-types.js").ViatomCheckmeProLiveReading> : {
        readonly values: K extends "heartRate" ? Uint16Array<ArrayBufferLike> : Uint8Array<ArrayBufferLike>;
        readonly unit: K extends "heartRate" ? "bpm" : "%";
        readonly validity: "not-specified";
        readonly clockBasis: "host-receipt";
    }) | undefined;
}; }>;
