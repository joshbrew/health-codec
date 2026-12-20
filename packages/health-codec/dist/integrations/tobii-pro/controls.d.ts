import { type TobiiProValue } from "./types.js";
import type { TobiiProControl, TobiiProCalibrationMode } from "./control-types.js";
export declare function tobiiProControlPolicy(input?: readonly TobiiProControl[]): readonly any[];
export declare function tobiiProControlArgument(method: string, value: unknown, mode: TobiiProCalibrationMode | null): TobiiProValue;
/** Normalizes only SDK object properties into the existing wire dictionary. Bounds/checks complete expected outputs;no numeric/string repair or omitted samples. */
export declare function validateTobiiProControlResult<M extends keyof import("./control-types.js").TobiiProControlResults>(method: M, input: unknown): import("./control-types.js").TobiiProControlResults[M];
/** Bounded reported enumeration only. Original SDK order/duplicates remain;no selection/subscription/owner inference. */
export declare function validateTobiiProDiscovery(input: unknown, maxDevices?: number): Omit<import("./control-types.js").TobiiProDiscovery, "complete" | "close">;
