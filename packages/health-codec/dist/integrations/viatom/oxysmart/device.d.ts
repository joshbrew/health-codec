import type { PcOximetryMapping, PcOximetrySignal, PcOximetryPpg } from "../pc-oximetry/device.js";
import type { ViatomOxySmartDeviceOptions } from "./types.js";
export type ViatomOxySmartMapping = PcOximetryMapping;
export type ViatomOxySmartSignal<K extends "oxygenSaturation" | "heartRate"> = PcOximetrySignal<K>;
export type ViatomOxySmartPpg = PcOximetryPpg;
/** Selected SpO2,pulse,PPG,event/profile methods,full correlated native data and .api tools. */
export declare function viatomOxySmartDevice<const M extends ViatomOxySmartMapping>(mapping: M & Record<Exclude<keyof M, keyof ViatomOxySmartMapping>, never>, input: ViatomOxySmartDeviceOptions): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, import("../pc-oximetry/types.js").PcOximetryConnection<"oxysmart-sdk139", "OxySmart", "oxysmart">, import("../pc-oximetry/types.js").PcOximetryReading<"oxysmart"> | {
    readonly kind: "oxysmart-profile";
    readonly profile: import("../pc-oximetry/types.js").PcOximetryMetadata<"oxysmart-sdk139", "OxySmart", "oxysmart">;
}, { readonly [K in (M & Record<Exclude<keyof M, keyof PcOximetryMapping>, never> extends infer T ? { [K in keyof T]-?: undefined extends T[K] ? never : K; } : never)[keyof M | Exclude<keyof M, keyof PcOximetryMapping>]]: import("../../../api/pull.js").PullRoute<import("../pc-oximetry/types.js").PcOximetryConnection<"oxysmart-sdk139", "OxySmart", "oxysmart">, import("../pc-oximetry/types.js").PcOximetryReading<"oxysmart"> | {
    readonly kind: "oxysmart-profile";
    readonly profile: import("../pc-oximetry/types.js").PcOximetryMetadata<"oxysmart-sdk139", "OxySmart", "oxysmart">;
}> & {
    select(r: import("../pc-oximetry/types.js").PcOximetryReading<"oxysmart"> | {
        readonly kind: "oxysmart-profile";
        readonly profile: import("../pc-oximetry/types.js").PcOximetryMetadata<"oxysmart-sdk139", "OxySmart", "oxysmart">;
    }): (K extends "heartRate" | "oxygenSaturation" ? PcOximetrySignal<K> : K extends "ppg" ? PcOximetryPpg : K extends "events" ? import("../../../api/types.js").HealthEventBatch<import("../pc-oximetry/types.js").PcOximetryReading<"oxysmart">> : import("../pc-oximetry/types.js").PcOximetryMetadata<"oxysmart-sdk139", "OxySmart", "oxysmart">) | undefined;
}; }>;
