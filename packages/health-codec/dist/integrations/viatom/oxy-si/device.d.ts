import { type ViatomAutomaticMapping } from "../oxy-auto/device.js";
import type { ViatomSiOptions, ViatomSiModel } from "./types.js";
export interface ViatomSiMapping extends ViatomAutomaticMapping {
}
/** Exact selected Si model/SDK-ID and transport provenance hints with the familiar automatic getters/native .api. */
export declare function viatomSiDevice<const M extends ViatomSiMapping, const N extends ViatomSiModel>(mapping: M & Record<Exclude<keyof M, keyof ViatomSiMapping>, never>, input: Omit<ViatomSiOptions<N>, "signal">): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, import("../oxy-auto/types.js").ViatomAutomaticConnection<"oxy-si-sdk139-plaintext", N, Readonly<{
    readonly "Si PO6": 120;
    readonly "Si PO2": 130;
    readonly "Si PO4": 174;
}>[N], "oxy-si">, import("../oxy-auto/types.js").ViatomAutomaticReading<"oxy-si"> | {
    readonly kind: "profile";
    readonly profile: import("../oxy-auto/types.js").ViatomAutomaticMetadata<"oxy-si-sdk139-plaintext", N, Readonly<{
        readonly "Si PO6": 120;
        readonly "Si PO2": 130;
        readonly "Si PO4": 174;
    }>[N], "oxy-si">;
}, { readonly [K in (M & Record<Exclude<keyof M, keyof ViatomSiMapping>, never> extends infer T ? { [K in keyof T]-?: undefined extends T[K] ? never : K; } : never)[keyof M | Exclude<keyof M, keyof ViatomSiMapping>]]: import("../../../api/pull.js").PullRoute<import("../oxy-auto/types.js").ViatomAutomaticConnection<"oxy-si-sdk139-plaintext", N, Readonly<{
    readonly "Si PO6": 120;
    readonly "Si PO2": 130;
    readonly "Si PO4": 174;
}>[N], "oxy-si">, import("../oxy-auto/types.js").ViatomAutomaticReading<"oxy-si"> | {
    readonly kind: "profile";
    readonly profile: import("../oxy-auto/types.js").ViatomAutomaticMetadata<"oxy-si-sdk139-plaintext", N, Readonly<{
        readonly "Si PO6": 120;
        readonly "Si PO2": 130;
        readonly "Si PO4": 174;
    }>[N], "oxy-si">;
}> & {
    select(r: import("../oxy-auto/types.js").ViatomAutomaticReading<"oxy-si"> | {
        readonly kind: "profile";
        readonly profile: import("../oxy-auto/types.js").ViatomAutomaticMetadata<"oxy-si-sdk139-plaintext", N, Readonly<{
            readonly "Si PO6": 120;
            readonly "Si PO2": 130;
            readonly "Si PO4": 174;
        }>[N], "oxy-si">;
    }): (K extends "heartRate" | "oxygenSaturation" ? import("../oxy-auto/device.js").ViatomAutomaticSignal<K> : K extends "ppg" ? (M & Record<Exclude<keyof M, keyof ViatomSiMapping>, never>)[K] extends infer T_1 ? T_1 extends (M & Record<Exclude<keyof M, keyof ViatomSiMapping>, never>)[K] ? T_1 extends "raw-optical" ? import("../oxy-s3/types.js").ViatomS3Ppg : import("../oxy-s3/types.js").ViatomS3Wave : never : never : K extends "accelerometer" ? import("../oxy-s3/types.js").ViatomS3Accelerometer : K extends "sleep" ? import("../oxy-s3/types.js").ViatomS3Sleep : K extends "activity" ? import("../oxy-s3/types.js").ViatomS3Parameters : K extends "events" ? import("../../../api/types.js").HealthEventBatch<import("../oxy-auto/types.js").ViatomAutomaticReading<"oxy-si">> : import("../oxy-auto/types.js").ViatomAutomaticMetadata<"oxy-si-sdk139-plaintext", N, Readonly<{
        readonly "Si PO6": 120;
        readonly "Si PO2": 130;
        readonly "Si PO4": 174;
    }>[N], "oxy-si">) | undefined;
}; }>;
