import { type NeuroelectricsInfo } from "./types.js";
export declare function neInteger(n: number, min: number, max: number): number;
export declare function neText(s: string): string;
/** Bounded companion metadata parser. Unknown sections/fields remain in text/fields; known duplicate scalars and invalid numeric declarations fail explicitly. */
export declare function readNeuroelectricsInfo(input: string | Uint8Array, options?: {
    readonly maxBytes?: number;
}): NeuroelectricsInfo;
