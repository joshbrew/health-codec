import { type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import type { ViatomPc100DeviceOptions, ViatomPc100Connection, ViatomPc100Reading, ViatomPc100Metadata, ViatomPc100Oxygen, ViatomPc100Wave, ViatomPc100BpResult, ViatomPc100BpError, ViatomPc100BpProgress } from "./types.js";
export interface ViatomPc100Mapping {
    readonly bloodPressure?: true;
    readonly oxygenSaturation?: true;
    readonly heartRate?: true;
    readonly ppg?: true;
    readonly events?: true;
    readonly profile?: true;
}
export type ViatomPc100BloodPressure = ViatomPc100BpResult | ViatomPc100BpError | ViatomPc100BpProgress;
export interface ViatomPc100HeartRate {
    readonly values: Uint16Array;
    readonly unit: "bpm";
    readonly origin: "oxygen" | "blood-pressure";
    readonly native: ViatomPc100Oxygen | ViatomPc100BpResult;
    readonly clockBasis: "host-receipt";
    readonly documentedNominalRateHz: 1 | null;
}
export interface ViatomPc100OxygenSignal {
    readonly values: Uint8Array;
    readonly invalid: Uint8Array;
    readonly outsideDocumentedRange: Uint8Array;
    readonly unit: "%";
    readonly parameters: ViatomPc100Oxygen;
    readonly clockBasis: "host-receipt";
}
export interface ViatomPc100Ppg extends ViatomPc100Wave {
    readonly startIndex: number;
    readonly clockBasis: "host-retained-sample-index";
    readonly continuity: "not-established";
}
type Reading = ViatomPc100Reading | {
    readonly kind: "pc100-profile";
    readonly source: ViatomPc100DeviceOptions["source"];
    readonly profile: ViatomPc100Metadata;
};
type Data<K> = K extends "bloodPressure" ? ViatomPc100BloodPressure : K extends "oxygenSaturation" ? ViatomPc100OxygenSignal : K extends "heartRate" ? ViatomPc100HeartRate : K extends "ppg" ? ViatomPc100Ppg : K extends "events" ? HealthEventBatch<ViatomPc100Reading> : ViatomPc100Metadata;
type Routes<M> = {
    readonly [K in keyof M]: PullRoute<ViatomPc100Connection, Reading> & {
        select(r: Reading): Data<K> | undefined;
    };
};
/** Selected familiar getters over one native FIFO. BP result/error/progress are typed variants;auxiliary uncalibrated modules remain native/events. */
export declare function viatomPc100Device<const M extends ViatomPc100Mapping>(mapping: M & Record<Exclude<keyof M, keyof ViatomPc100Mapping>, never>, input: ViatomPc100DeviceOptions): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, ViatomPc100Connection, Reading, Routes<M>>;
export {};
