import type { WfdbHeader, WfdbLimits } from "./types.js";
export declare const decimal: RegExp;
export declare const number: (s: string) => number;
export declare const integer: (s: string, min?: number, max?: number) => number;
export declare const big: (s: string) => bigint;
export declare const limit: (v: number | undefined, d: number, max: number, min?: number) => number;
export declare function wfdbLimits(o?: WfdbLimits): Readonly<{
    maxHeaderBytes: number;
    maxLineBytes: number;
    maxSignals: number;
    maxSegments: number;
    maxReadBytes: number;
    maxReplayBytes: number;
    maxFileBytes: number;
    timeoutMs: number;
}>;
/** Parse the established header grammar; defaults are explicit and the complete UTF-8 bytes/text are preserved. No filenames are opened. */
export declare function parseWfdbHeader(input: Uint8Array, options?: WfdbLimits): WfdbHeader;
