import { type ViatomAutomaticMapping, type ViatomAutomaticSignal } from "../oxy-auto/device.js";
import type { ViatomS3Options } from "./types.js";
export interface ViatomS3Mapping extends ViatomAutomaticMapping {
}
export interface ViatomS3Signal<K> extends ViatomAutomaticSignal<K> {
}
/** Selected S3 getters and literal metadata over the canonical automatic FIFO/projection. */
export declare function viatomS3Device<const M extends ViatomS3Mapping>(mapping: M & Record<Exclude<keyof M, keyof ViatomS3Mapping>, never>, input: Omit<ViatomS3Options, "signal">): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, import("../oxy-auto/types.js").ViatomAutomaticConnection<"oxy-s3-sdk139-plaintext", "BBSM S3", 199, "oxy-s3">, import("../oxy-auto/types.js").ViatomAutomaticReading<"oxy-s3"> | {
    readonly kind: "profile";
    readonly profile: import("../oxy-auto/types.js").ViatomAutomaticMetadata<"oxy-s3-sdk139-plaintext", "BBSM S3", 199, "oxy-s3">;
}, { readonly [K in (M & Record<Exclude<keyof M, keyof ViatomS3Mapping>, never> extends infer T ? { [K in keyof T]-?: undefined extends T[K] ? never : K; } : never)[keyof M | Exclude<keyof M, keyof ViatomS3Mapping>]]: import("../../../api/pull.js").PullRoute<import("../oxy-auto/types.js").ViatomAutomaticConnection<"oxy-s3-sdk139-plaintext", "BBSM S3", 199, "oxy-s3">, import("../oxy-auto/types.js").ViatomAutomaticReading<"oxy-s3"> | {
    readonly kind: "profile";
    readonly profile: import("../oxy-auto/types.js").ViatomAutomaticMetadata<"oxy-s3-sdk139-plaintext", "BBSM S3", 199, "oxy-s3">;
}> & {
    select(r: import("../oxy-auto/types.js").ViatomAutomaticReading<"oxy-s3"> | {
        readonly kind: "profile";
        readonly profile: import("../oxy-auto/types.js").ViatomAutomaticMetadata<"oxy-s3-sdk139-plaintext", "BBSM S3", 199, "oxy-s3">;
    }): (K extends "heartRate" | "oxygenSaturation" ? ViatomAutomaticSignal<K> : K extends "ppg" ? (M & Record<Exclude<keyof M, keyof ViatomS3Mapping>, never>)[K] extends infer T_1 ? T_1 extends (M & Record<Exclude<keyof M, keyof ViatomS3Mapping>, never>)[K] ? T_1 extends "raw-optical" ? import("./types.js").ViatomS3Ppg : import("./types.js").ViatomS3Wave : never : never : K extends "accelerometer" ? import("./types.js").ViatomS3Accelerometer : K extends "sleep" ? import("./types.js").ViatomS3Sleep : K extends "activity" ? import("./types.js").ViatomS3Parameters : K extends "events" ? import("../../../api/types.js").HealthEventBatch<import("../oxy-auto/types.js").ViatomAutomaticReading<"oxy-s3">> : import("../oxy-auto/types.js").ViatomAutomaticMetadata<"oxy-s3-sdk139-plaintext", "BBSM S3", 199, "oxy-s3">) | undefined;
}; }>;
