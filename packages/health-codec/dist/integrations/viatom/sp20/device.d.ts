import { type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import type { ViatomSp20DeviceOptions, ViatomSp20Connection, ViatomSp20Reading, ViatomSp20Metadata, ViatomSp20Parameters, ViatomSp20Wave, ViatomSp20Temperature } from "./types.js";
export interface ViatomSp20Mapping {
    readonly oxygenSaturation?: true;
    readonly heartRate?: true;
    readonly ppg?: true;
    readonly temperature?: true;
    readonly events?: true;
    readonly profile?: true;
}
export interface ViatomSp20Signal<K extends "oxygenSaturation" | "heartRate"> {
    readonly values: K extends "oxygenSaturation" ? Uint8Array : Uint16Array;
    readonly invalid: Uint8Array;
    readonly outsideDocumentedRange: Uint8Array;
    readonly unit: K extends "oxygenSaturation" ? "%" : "bpm";
    readonly parameters: ViatomSp20Parameters;
    readonly clockBasis: "host-receipt";
    readonly documentedNominalRateHz: 1;
}
export interface ViatomSp20Ppg extends ViatomSp20Wave {
    readonly startIndex: number;
    readonly clockBasis: "host-retained-sample-index";
    readonly continuity: "not-established";
}
type Keys<M> = {
    [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
type Reading = ViatomSp20Reading | {
    readonly kind: "sp20-profile";
    readonly profile: ViatomSp20Metadata;
};
type Data<K> = K extends "oxygenSaturation" | "heartRate" ? ViatomSp20Signal<K> : K extends "ppg" ? ViatomSp20Ppg : K extends "temperature" ? ViatomSp20Temperature : K extends "events" ? HealthEventBatch<ViatomSp20Reading> : ViatomSp20Metadata;
type Routes<M> = {
    readonly [K in Keys<M>]: PullRoute<ViatomSp20Connection, Reading> & {
        select(r: Reading): Data<K> | undefined;
    };
};
/** Familiar selected SpO2/HR/PPG/temperature/event/profile getters over one bounded native cursor.
 * Use one correlated parameters payload/events when values must share a packet;no replay or per-getter queue.
 */
export declare function viatomSp20Device<const M extends ViatomSp20Mapping>(mapping: M & Record<Exclude<keyof M, keyof ViatomSp20Mapping>, never>, input: ViatomSp20DeviceOptions): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, ViatomSp20Connection, Reading, Routes<M>>;
export {};
