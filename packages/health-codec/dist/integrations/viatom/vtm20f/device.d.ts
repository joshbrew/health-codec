import { type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import type { ViatomVtm20fConnection, ViatomVtm20fDeviceOptions, ViatomVtm20fReading, ViatomVtm20fParameters, ViatomVtm20fWave, ViatomVtm20fMetadata } from "./types.js";
export interface ViatomVtm20fMapping {
    readonly oxygenSaturation?: true;
    readonly heartRate?: true;
    readonly ppg?: true;
    readonly events?: true;
    readonly profile?: true;
}
export interface ViatomVtm20fOxygen {
    readonly values: Uint8Array;
    readonly invalid: Uint8Array;
    readonly outsideDocumentedRange: Uint8Array;
    readonly unit: "%";
    readonly parameters: ViatomVtm20fParameters;
    readonly clockBasis: "host-receipt";
    readonly documentedNominalRateHz: 1;
}
export interface ViatomVtm20fHeartRate {
    readonly values: Uint16Array;
    readonly invalid: Uint8Array;
    readonly outsideDocumentedRange: Uint8Array;
    readonly unit: "bpm";
    readonly parameters: ViatomVtm20fParameters;
    readonly clockBasis: "host-receipt";
    readonly documentedNominalRateHz: 1;
}
export interface ViatomVtm20fPpg extends ViatomVtm20fWave {
    readonly values: Uint8Array;
    readonly startIndex: number;
    readonly clockBasis: "host-retained-sample-index";
    readonly continuity: "not-established";
}
type Reading = ViatomVtm20fReading | {
    readonly kind: "vtm20f-profile";
    readonly profile: ViatomVtm20fMetadata;
};
type Data<K> = K extends "oxygenSaturation" ? ViatomVtm20fOxygen : K extends "heartRate" ? ViatomVtm20fHeartRate : K extends "ppg" ? ViatomVtm20fPpg : K extends "events" ? HealthEventBatch<ViatomVtm20fReading> : ViatomVtm20fMetadata;
type Routes<M> = {
    readonly [K in keyof M]: PullRoute<ViatomVtm20fConnection, Reading> & {
        select(r: Reading): Data<K> | undefined;
    };
};
/** Familiar selected SpO2/HR/PPG/events/profile over one cursor;full correlated parameters and canonical .api.connection()/readBatch available. */
export declare function viatomVtm20fDevice<const M extends ViatomVtm20fMapping>(mapping: M & Record<Exclude<keyof M, keyof ViatomVtm20fMapping>, never>, input: ViatomVtm20fDeviceOptions): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, ViatomVtm20fConnection, Reading, Routes<M>>;
export {};
