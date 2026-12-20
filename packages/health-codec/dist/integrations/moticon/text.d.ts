import { type MoticonTextInput, type MoticonTextOptions, type MoticonTextConnection } from "./types.js";
/** Incremental random-access file reader; no resampling,imputation or SDK dependency. */
export declare function openMoticonText(input: MoticonTextInput, options: MoticonTextOptions): Promise<MoticonTextConnection>;
