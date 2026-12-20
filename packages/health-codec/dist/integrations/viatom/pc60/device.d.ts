import type { PcOximetryMapping, PcOximetrySignal, PcOximetryPpg } from "../pc-oximetry/device.js";
import type { ViatomPc60DeviceOptions } from "./types.js";
export type ViatomPc60Mapping = PcOximetryMapping;
export type ViatomPc60Signal<K extends "oxygenSaturation" | "heartRate"> = PcOximetrySignal<K>;
export type ViatomPc60Ppg = PcOximetryPpg;
/** Selected SpO2,pulse,PPG,event/profile methods,full correlated native data and .api tools. */
export declare function viatomPc60Device<const M extends ViatomPc60Mapping>(mapping: M & Record<Exclude<keyof M, keyof ViatomPc60Mapping>, never>, input: ViatomPc60DeviceOptions): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, import("../pc-oximetry/types.js").PcOximetryConnection<"pc60-sdk139", "PC-60FW" | "PC-60NW" | "PC-60NW-1" | "PC-60NW-WPS" | "PC-60NW_BLE" | "PC-60NW_SN", "pc60">, import("../pc-oximetry/types.js").PcOximetryReading<"pc60"> | {
    readonly kind: "pc60-profile";
    readonly profile: import("../pc-oximetry/types.js").PcOximetryMetadata<"pc60-sdk139", "PC-60FW" | "PC-60NW" | "PC-60NW-1" | "PC-60NW-WPS" | "PC-60NW_BLE" | "PC-60NW_SN", "pc60">;
}, { readonly [K in (M & Record<Exclude<keyof M, keyof PcOximetryMapping>, never> extends infer T ? { [K in keyof T]-?: undefined extends T[K] ? never : K; } : never)[keyof M | Exclude<keyof M, keyof PcOximetryMapping>]]: import("../../../api/pull.js").PullRoute<import("../pc-oximetry/types.js").PcOximetryConnection<"pc60-sdk139", "PC-60FW" | "PC-60NW" | "PC-60NW-1" | "PC-60NW-WPS" | "PC-60NW_BLE" | "PC-60NW_SN", "pc60">, import("../pc-oximetry/types.js").PcOximetryReading<"pc60"> | {
    readonly kind: "pc60-profile";
    readonly profile: import("../pc-oximetry/types.js").PcOximetryMetadata<"pc60-sdk139", "PC-60FW" | "PC-60NW" | "PC-60NW-1" | "PC-60NW-WPS" | "PC-60NW_BLE" | "PC-60NW_SN", "pc60">;
}> & {
    select(r: import("../pc-oximetry/types.js").PcOximetryReading<"pc60"> | {
        readonly kind: "pc60-profile";
        readonly profile: import("../pc-oximetry/types.js").PcOximetryMetadata<"pc60-sdk139", "PC-60FW" | "PC-60NW" | "PC-60NW-1" | "PC-60NW-WPS" | "PC-60NW_BLE" | "PC-60NW_SN", "pc60">;
    }): (K extends "heartRate" | "oxygenSaturation" ? PcOximetrySignal<K> : K extends "ppg" ? PcOximetryPpg : K extends "events" ? import("../../../api/types.js").HealthEventBatch<import("../pc-oximetry/types.js").PcOximetryReading<"pc60">> : import("../pc-oximetry/types.js").PcOximetryMetadata<"pc60-sdk139", "PC-60FW" | "PC-60NW" | "PC-60NW-1" | "PC-60NW-WPS" | "PC-60NW_BLE" | "PC-60NW_SN", "pc60">) | undefined;
}; }>;
