import type { LslDescriptor } from "../../bridges/types.js";
import { type TmsiConfig, type TmsiMetadata } from "./types.js";
export declare const tmsiMetrics: readonly ["eeg", "emg", "ecg", "eog"];
export declare function tmsiInteger(n: number, min: number, max: number): number;
/** One immutable source/row map; a row cannot acquire competing physiological meanings through two getters. */
export declare function validateTmsiConfig<const C extends TmsiConfig>(input: C): Readonly<C>;
/** Shared bounded XML envelope plus TMSi's indexed row/synchronization profile. */
export declare function readTmsiMetadata(input: LslDescriptor, config: TmsiConfig): Promise<TmsiMetadata>;
