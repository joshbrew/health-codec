import type { LslDescriptor } from "../../bridges/types.js";
import { type MentalabConfig, type MentalabMetadata } from "./types.js";
export declare const mentalabMetrics: readonly ["eeg", "emg", "ecg", "eog"];
export declare const mentalabOrientationNames: readonly ["ax", "ay", "az", "gx", "gy", "gz", "mx", "my", "mz", "quat_w", "quat_x", "quat_y", "quat_z"];
export declare const mentalabOrientationUnits: readonly ["mg", "mg", "mg", "mdps", "mdps", "mdps", "mgauss", "mgauss", "mgauss", "1", "1", "1", "1"];
export declare function mentalabInteger(value: number, min: number, max: number): number;
/** Copy host selections before asynchronous setup. No implicit physiology or model/radio inference. */
export declare function validateMentalabConfig<const C extends MentalabConfig>(input: C): Readonly<C>;
/** Exact explorepy LslServer outlet contract, including name/source_id asymmetry and9-data/13-description motion layout. */
export declare function readMentalabMetadata<const C extends MentalabConfig>(input: LslDescriptor, value: C): Promise<MentalabMetadata<C["kind"]>>;
