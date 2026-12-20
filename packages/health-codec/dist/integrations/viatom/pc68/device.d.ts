import { type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import type { ViatomPc68DeviceOptions, ViatomPc68Connection, ViatomPc68Reading, ViatomPc68Metadata, ViatomPc68Parameters, ViatomPc68Wave } from "./types.js";
export interface ViatomPc68Mapping {
    readonly oxygenSaturation?: true;
    readonly heartRate?: true;
    readonly ppg?: true;
    readonly events?: true;
    readonly profile?: true;
}
export interface ViatomPc68Signal<K extends "oxygenSaturation" | "heartRate"> {
    readonly values: K extends "oxygenSaturation" ? Uint8Array : Uint16Array;
    readonly invalid: Uint8Array;
    readonly outsideDocumentedRange: Uint8Array;
    readonly unit: K extends "oxygenSaturation" ? "%" : "bpm";
    readonly parameters: ViatomPc68Parameters;
    readonly clockBasis: "host-receipt";
    readonly documentedNominalRateHz: 1;
}
export interface ViatomPc68Ppg extends ViatomPc68Wave {
    readonly startIndex: number;
    readonly clockBasis: "host-retained-sample-index";
    readonly continuity: "not-established";
}
type Keys<M> = {
    [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
type Reading = ViatomPc68Reading | {
    readonly kind: "pc68-profile";
    readonly profile: ViatomPc68Metadata;
};
type Data<K> = K extends "oxygenSaturation" | "heartRate" ? ViatomPc68Signal<K> : K extends "ppg" ? ViatomPc68Ppg : K extends "events" ? HealthEventBatch<ViatomPc68Reading> : ViatomPc68Metadata;
type Routes<M> = {
    readonly [K in Keys<M>]: PullRoute<ViatomPc68Connection, Reading> & {
        select(r: Reading): Data<K> | undefined;
    };
};
/** Familiar selected live getters;full PC68 voltage/probe/status parameters accompany normalized quantities. One shared FIFO. */
export declare function viatomPc68Device<const M extends ViatomPc68Mapping>(mapping: M & Record<Exclude<keyof M, keyof ViatomPc68Mapping>, never>, input: ViatomPc68DeviceOptions): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, ViatomPc68Connection, Reading, Routes<M>>;
export {};
