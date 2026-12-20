import { type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import type { ViatomPc300DeviceOptions, ViatomPc300Model, ViatomPc300Connection, ViatomPc300Reading, ViatomPc300Metadata, ViatomPc300Oxygen, ViatomPc300Ppg, ViatomPc300Ecg, ViatomPc300EcgResult, ViatomPc300Glucose, ViatomPc300Temperature, ViatomPc300BpResult, ViatomPc300BpError, ViatomPc300BpProgress } from "./types.js";
export interface ViatomPc300Mapping {
    readonly ecg?: true;
    readonly glucose?: true;
    readonly temperature?: true;
    readonly bloodPressure?: true;
    readonly oxygenSaturation?: true;
    readonly heartRate?: true;
    readonly ppg?: true;
    readonly events?: true;
    readonly profile?: true;
}
export type ViatomPc300BloodPressure = ViatomPc300BpResult | ViatomPc300BpError | ViatomPc300BpProgress;
export interface ViatomPc300HeartRate {
    readonly values: Uint16Array;
    readonly unit: "bpm";
    readonly origin: "oxygen" | "blood-pressure" | "ecg";
    readonly native: ViatomPc300Oxygen | ViatomPc300BpResult | ViatomPc300EcgResult;
    readonly clockBasis: "host-receipt";
    readonly documentedNominalRateHz: 1 | null;
}
export interface ViatomPc300OxygenSignal {
    readonly values: Uint8Array;
    readonly invalid: Uint8Array;
    readonly outsideDocumentedRange: Uint8Array;
    readonly unit: "%";
    readonly parameters: ViatomPc300Oxygen;
    readonly clockBasis: "host-receipt";
}
export interface ViatomPc300PpgSignal extends ViatomPc300Ppg {
    readonly startIndex: number;
    readonly clockBasis: "host-retained-sample-index";
    readonly continuity: "not-established";
}
type Reading<Model extends ViatomPc300Model> = ViatomPc300Reading | {
    readonly kind: "pc300-profile";
    readonly source: ViatomPc300DeviceOptions["source"];
    readonly profile: ViatomPc300Metadata<Model>;
};
export interface ViatomPc300EcgSignal extends ViatomPc300Ecg {
    readonly startIndex: number;
    readonly clockBasis: "host-retained-sample-index";
    readonly continuity: "not-established";
}
type Data<K, Model extends ViatomPc300Model> = K extends "ecg" ? ViatomPc300EcgSignal : K extends "glucose" ? ViatomPc300Glucose : K extends "temperature" ? ViatomPc300Temperature : K extends "bloodPressure" ? ViatomPc300BloodPressure : K extends "oxygenSaturation" ? ViatomPc300OxygenSignal : K extends "heartRate" ? ViatomPc300HeartRate : K extends "ppg" ? ViatomPc300PpgSignal : K extends "events" ? HealthEventBatch<ViatomPc300Reading> : ViatomPc300Metadata<Model>;
type Routes<M, Model extends ViatomPc300Model> = {
    readonly [K in keyof M]: PullRoute<ViatomPc300Connection<Model>, Reading<Model>> & {
        select(r: Reading<Model>): Data<K, Model> | undefined;
    };
};
/** Selected familiar getters over one native FIFO. BP result/error/progress are typed variants;ECG/glucose/temperature retain their specific native projections and validity flags. */
export declare function viatomPc300Device<const M extends ViatomPc300Mapping, const Model extends ViatomPc300Model>(mapping: M & Record<Exclude<keyof M, keyof ViatomPc300Mapping>, never>, input: ViatomPc300DeviceOptions<Model>): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, ViatomPc300Connection<Model>, Reading<Model>, Routes<M, Model>>;
export {};
