import { type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import type { ViatomAp20DeviceOptions, ViatomAp20Connection, ViatomAp20Reading, ViatomAp20Metadata, ViatomAp20Parameters, ViatomAp20Wave, ViatomAp20BreathParameters, ViatomAp20BreathWave } from "./types.js";
export interface ViatomAp20Mapping {
    readonly oxygenSaturation?: true;
    readonly heartRate?: true;
    readonly ppg?: true;
    readonly respiration?: true;
    readonly events?: true;
    readonly profile?: true;
}
export interface ViatomAp20Signal<K extends "oxygenSaturation" | "heartRate"> {
    readonly values: K extends "oxygenSaturation" ? Uint8Array : Uint16Array;
    readonly invalid: Uint8Array;
    readonly outsideDocumentedRange: Uint8Array;
    readonly unit: K extends "oxygenSaturation" ? "%" : "bpm";
    readonly parameters: ViatomAp20Parameters;
    readonly clockBasis: "host-receipt";
    readonly documentedNominalRateHz: 1;
}
export interface ViatomAp20Ppg extends ViatomAp20Wave {
    readonly startIndex: number;
    readonly clockBasis: "host-retained-sample-index";
    readonly continuity: "not-established";
}
/** Independent nasal waveform index counts retained host samples only;rate packets carry no index. */
export type ViatomAp20Respiration = (ViatomAp20BreathParameters & {
    readonly clockBasis: "host-receipt";
}) | (ViatomAp20BreathWave & {
    readonly startIndex: number;
    readonly clockBasis: "host-retained-sample-index";
    readonly continuity: "not-established";
});
type Keys<M> = {
    [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
type Reading = ViatomAp20Reading | {
    readonly kind: "ap20-profile";
    readonly profile: ViatomAp20Metadata;
};
type Data<K> = K extends "oxygenSaturation" | "heartRate" ? ViatomAp20Signal<K> : K extends "ppg" ? ViatomAp20Ppg : K extends "respiration" ? ViatomAp20Respiration : K extends "events" ? HealthEventBatch<ViatomAp20Reading> : ViatomAp20Metadata;
type Routes<M> = {
    readonly [K in Keys<M>]: PullRoute<ViatomAp20Connection, Reading> & {
        select(r: Reading): Data<K> | undefined;
    };
};
/** Familiar selected SpO2/HR/PPG/respiration/event/profile getters over one bounded native cursor.
 * Use one correlated parameters payload/events when values must share a packet;no replay or per-getter queue.
 */
export declare function viatomAp20Device<const M extends ViatomAp20Mapping>(mapping: M & Record<Exclude<keyof M, keyof ViatomAp20Mapping>, never>, input: ViatomAp20DeviceOptions): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, ViatomAp20Connection, Reading, Routes<M>>;
export {};
