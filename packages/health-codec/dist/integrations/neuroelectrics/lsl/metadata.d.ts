import type { LslDescriptor } from "../../../bridges/types.js";
import { type NeuroelectricsLslConfig, type NeuroelectricsLslMetadata } from "./types.js";
export declare const neuroelectricsLslProfiles: Readonly<{
    readonly eeg: Readonly<{
        type: "EEG";
        format: "float32";
        rate: 500;
        counts: number[];
    }>;
    readonly accelerometer: Readonly<{
        type: "Accelerometer";
        format: "float32";
        rate: 100;
        counts: number[];
    }>;
    readonly events: Readonly<{
        type: "Markers";
        format: "int32";
        rate: 0;
        counts: number[];
    }>;
    readonly quality: Readonly<{
        type: "Quality";
        format: "float32";
        rate: 1;
        counts: number[];
    }>;
}>;
export declare function neLslInteger(v: number, min: number, max: number): number;
/** Immutable explicit NIC outlet contract. No source-ID/MAC/unit/axis inference. */
export declare function validateNeuroelectricsLslConfig<const C extends NeuroelectricsLslConfig>(input: C): Readonly<C>;
export declare function readNeuroelectricsLslMetadata(d: LslDescriptor, input: NeuroelectricsLslConfig): Promise<NeuroelectricsLslMetadata>;
