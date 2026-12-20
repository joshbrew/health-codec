import { type ViatomAutomaticMapping } from "../oxy-auto/device.js";
import type { ViatomS2Options } from "./types.js";
export interface ViatomS2Mapping extends ViatomAutomaticMapping {
}
/** Exact model65/family/profile hints and familiar getters;feed enable remains explicit. */
export declare function viatomS2Device<const M extends ViatomS2Mapping>(mapping: M & Record<Exclude<keyof M, keyof ViatomS2Mapping>, never>, input: Omit<ViatomS2Options, "signal">): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, import("../oxy-auto/types.js").ViatomAutomaticConnection<"oxy-s2-sdk139-plaintext", "BBSM S2", 65, "oxy-s2">, import("../oxy-auto/types.js").ViatomAutomaticReading<"oxy-s2"> | {
    readonly kind: "profile";
    readonly profile: import("../oxy-auto/types.js").ViatomAutomaticMetadata<"oxy-s2-sdk139-plaintext", "BBSM S2", 65, "oxy-s2">;
}, { readonly [K in (M & Record<Exclude<keyof M, keyof ViatomS2Mapping>, never> extends infer T ? { [K in keyof T]-?: undefined extends T[K] ? never : K; } : never)[keyof M | Exclude<keyof M, keyof ViatomS2Mapping>]]: import("../../../api/pull.js").PullRoute<import("../oxy-auto/types.js").ViatomAutomaticConnection<"oxy-s2-sdk139-plaintext", "BBSM S2", 65, "oxy-s2">, import("../oxy-auto/types.js").ViatomAutomaticReading<"oxy-s2"> | {
    readonly kind: "profile";
    readonly profile: import("../oxy-auto/types.js").ViatomAutomaticMetadata<"oxy-s2-sdk139-plaintext", "BBSM S2", 65, "oxy-s2">;
}> & {
    select(r: import("../oxy-auto/types.js").ViatomAutomaticReading<"oxy-s2"> | {
        readonly kind: "profile";
        readonly profile: import("../oxy-auto/types.js").ViatomAutomaticMetadata<"oxy-s2-sdk139-plaintext", "BBSM S2", 65, "oxy-s2">;
    }): (K extends "heartRate" | "oxygenSaturation" ? import("../oxy-auto/device.js").ViatomAutomaticSignal<K> : K extends "ppg" ? (M & Record<Exclude<keyof M, keyof ViatomS2Mapping>, never>)[K] extends infer T_1 ? T_1 extends (M & Record<Exclude<keyof M, keyof ViatomS2Mapping>, never>)[K] ? T_1 extends "raw-optical" ? import("../oxy-s3/types.js").ViatomS3Ppg : import("../oxy-s3/types.js").ViatomS3Wave : never : never : K extends "accelerometer" ? import("../oxy-s3/types.js").ViatomS3Accelerometer : K extends "sleep" ? import("../oxy-s3/types.js").ViatomS3Sleep : K extends "activity" ? import("../oxy-s3/types.js").ViatomS3Parameters : K extends "events" ? import("../../../api/types.js").HealthEventBatch<import("../oxy-auto/types.js").ViatomAutomaticReading<"oxy-s2">> : import("../oxy-auto/types.js").ViatomAutomaticMetadata<"oxy-s2-sdk139-plaintext", "BBSM S2", 65, "oxy-s2">) | undefined;
}; }>;
