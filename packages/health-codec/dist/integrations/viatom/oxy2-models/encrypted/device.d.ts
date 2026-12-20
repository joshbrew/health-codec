import type { ViatomOxy2AutomaticMapping } from "../automatic/types.js";
import type { ViatomOxy2Model } from "../types.js";
import type { ViatomOxy2EncryptedAutomaticOptions, ViatomOxy2EncryptedAutomaticConnection } from "./types.js";
/** Inert familiar automatic getters with concrete security/model hints. start({}) runs explicit key-reply setup,then only the requested full mask. */
export declare function viatomOxy2EncryptedAutomaticDevice<const M extends ViatomOxy2AutomaticMapping, const N extends ViatomOxy2Model>(mapping: M & Record<Exclude<keyof M, keyof ViatomOxy2AutomaticMapping>, never>, input: Omit<ViatomOxy2EncryptedAutomaticOptions<N>, "signal">): import("../../../../api/pull.js").PullDeviceDefinition<Record<string, never>, ViatomOxy2EncryptedAutomaticConnection<N>, import("../../oxy-auto/types.js").ViatomAutomaticReading<"oxy2"> | {
    readonly kind: "profile";
    readonly profile: import("./types.js").ViatomOxy2EncryptedAutomaticMetadata<N>;
}, { readonly [K in { [K in keyof M]-?: undefined extends M[K] ? never : K; }[keyof M]]: import("../../../../api/pull.js").PullRoute<ViatomOxy2EncryptedAutomaticConnection<N>, import("../../oxy-auto/types.js").ViatomAutomaticReading<"oxy2"> | {
    readonly kind: "profile";
    readonly profile: import("./types.js").ViatomOxy2EncryptedAutomaticMetadata<N>;
}> & {
    select(r: import("../../oxy-auto/types.js").ViatomAutomaticReading<"oxy2"> | {
        readonly kind: "profile";
        readonly profile: import("./types.js").ViatomOxy2EncryptedAutomaticMetadata<N>;
    }): (K extends "heartRate" | "oxygenSaturation" ? import("../../oxy-auto/device.js").ViatomAutomaticSignal<K> : K extends "ppg" ? M[K] extends infer T ? T extends M[K] ? T extends "raw-optical" ? import("../../oxy-s3/types.js").ViatomS3Ppg : import("../../oxy-s3/types.js").ViatomS3Wave : never : never : K extends "accelerometer" ? import("../../oxy-s3/types.js").ViatomS3Accelerometer : K extends "sleep" ? import("../../oxy-s3/types.js").ViatomS3Sleep : K extends "activity" ? import("../../oxy-s3/types.js").ViatomS3Parameters : K extends "events" ? import("../../../../api/types.js").HealthEventBatch<import("../../oxy-auto/types.js").ViatomAutomaticReading<"oxy2">> : import("./types.js").ViatomOxy2EncryptedAutomaticMetadata<N>) | undefined;
}; }>;
