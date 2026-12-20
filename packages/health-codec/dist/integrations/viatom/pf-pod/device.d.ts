import type { PcOximetryMapping, PcOximetrySignal, PcOximetryPpg } from "../pc-oximetry/device.js";
import type { ViatomPfPodDeviceOptions } from "./types.js";
export type ViatomPfPodMapping = PcOximetryMapping;
export type ViatomPfPodSignal<K extends "oxygenSaturation" | "heartRate"> = PcOximetrySignal<K>;
export type ViatomPfPodPpg = PcOximetryPpg;
/** Selected SpO2,pulse,PPG,event/profile methods,full correlated native data and .api tools. */
export declare function viatomPfPodDevice<const M extends ViatomPfPodMapping>(mapping: M & Record<Exclude<keyof M, keyof ViatomPfPodMapping>, never>, input: ViatomPfPodDeviceOptions): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, import("../pc-oximetry/types.js").PcOximetryConnection<"pf-pod-sdk139", import("./types.js").ViatomPfPodModel, "pf-pod">, import("../pc-oximetry/types.js").PcOximetryReading<"pf-pod"> | {
    readonly kind: "pf-pod-profile";
    readonly profile: import("../pc-oximetry/types.js").PcOximetryMetadata<"pf-pod-sdk139", import("./types.js").ViatomPfPodModel, "pf-pod">;
}, { readonly [K in (M & Record<Exclude<keyof M, keyof PcOximetryMapping>, never> extends infer T ? { [K in keyof T]-?: undefined extends T[K] ? never : K; } : never)[keyof M | Exclude<keyof M, keyof PcOximetryMapping>]]: import("../../../api/pull.js").PullRoute<import("../pc-oximetry/types.js").PcOximetryConnection<"pf-pod-sdk139", import("./types.js").ViatomPfPodModel, "pf-pod">, import("../pc-oximetry/types.js").PcOximetryReading<"pf-pod"> | {
    readonly kind: "pf-pod-profile";
    readonly profile: import("../pc-oximetry/types.js").PcOximetryMetadata<"pf-pod-sdk139", import("./types.js").ViatomPfPodModel, "pf-pod">;
}> & {
    select(r: import("../pc-oximetry/types.js").PcOximetryReading<"pf-pod"> | {
        readonly kind: "pf-pod-profile";
        readonly profile: import("../pc-oximetry/types.js").PcOximetryMetadata<"pf-pod-sdk139", import("./types.js").ViatomPfPodModel, "pf-pod">;
    }): (K extends "heartRate" | "oxygenSaturation" ? PcOximetrySignal<K> : K extends "ppg" ? PcOximetryPpg : K extends "events" ? import("../../../api/types.js").HealthEventBatch<import("../pc-oximetry/types.js").PcOximetryReading<"pf-pod">> : import("../pc-oximetry/types.js").PcOximetryMetadata<"pf-pod-sdk139", import("./types.js").ViatomPfPodModel, "pf-pod">) | undefined;
}; }>;
