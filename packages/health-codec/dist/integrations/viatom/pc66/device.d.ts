import type { PcOximetryMapping, PcOximetrySignal, PcOximetryPpg } from "../pc-oximetry/device.js";
import type { ViatomPc66DeviceOptions } from "./types.js";
export type ViatomPc66Mapping = PcOximetryMapping;
export type ViatomPc66Signal<K extends "oxygenSaturation" | "heartRate"> = PcOximetrySignal<K>;
export type ViatomPc66Ppg = PcOximetryPpg;
/** Selected SpO2,pulse,PPG,event/profile methods,full correlated native data and .api tools. */
export declare function viatomPc66Device<const M extends ViatomPc66Mapping>(mapping: M & Record<Exclude<keyof M, keyof ViatomPc66Mapping>, never>, input: ViatomPc66DeviceOptions): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, import("../pc-oximetry/types.js").PcOximetryConnection<"pc66-sdk139", import("./types.js").ViatomPc66Model, "pc66">, import("../pc-oximetry/types.js").PcOximetryReading<"pc66"> | {
    readonly kind: "pc66-profile";
    readonly profile: import("../pc-oximetry/types.js").PcOximetryMetadata<"pc66-sdk139", import("./types.js").ViatomPc66Model, "pc66">;
}, { readonly [K in (M & Record<Exclude<keyof M, keyof PcOximetryMapping>, never> extends infer T ? { [K in keyof T]-?: undefined extends T[K] ? never : K; } : never)[keyof M | Exclude<keyof M, keyof PcOximetryMapping>]]: import("../../../api/pull.js").PullRoute<import("../pc-oximetry/types.js").PcOximetryConnection<"pc66-sdk139", import("./types.js").ViatomPc66Model, "pc66">, import("../pc-oximetry/types.js").PcOximetryReading<"pc66"> | {
    readonly kind: "pc66-profile";
    readonly profile: import("../pc-oximetry/types.js").PcOximetryMetadata<"pc66-sdk139", import("./types.js").ViatomPc66Model, "pc66">;
}> & {
    select(r: import("../pc-oximetry/types.js").PcOximetryReading<"pc66"> | {
        readonly kind: "pc66-profile";
        readonly profile: import("../pc-oximetry/types.js").PcOximetryMetadata<"pc66-sdk139", import("./types.js").ViatomPc66Model, "pc66">;
    }): (K extends "heartRate" | "oxygenSaturation" ? PcOximetrySignal<K> : K extends "ppg" ? PcOximetryPpg : K extends "events" ? import("../../../api/types.js").HealthEventBatch<import("../pc-oximetry/types.js").PcOximetryReading<"pc66">> : import("../pc-oximetry/types.js").PcOximetryMetadata<"pc66-sdk139", import("./types.js").ViatomPc66Model, "pc66">) | undefined;
}; }>;
