import type { WfdbChannelBlock, WfdbPhysical, WfdbHeader } from "./types.js";
export declare const wfdbSampleFormats: readonly [0, 8, 16, 24, 32, 61, 80, 160, 212, 310, 311];
export declare const sentinel: (format: number) => number | null;
export declare function encodedBytes(n: number, format: number): number;
export declare function packedRange(start: number, count: number, format: number): {
    offset: number;
    bytes: number;
    skip: number;
};
/** Independent packed scalar decode; format8 returns signed differences, not reconstructed amplitudes. */
export declare function decodeWfdbSamples(bytes: Uint8Array, format: number, count: number, sampleOffset?: number): Int32Array;
/** Explicit affine projection. Unknown gain remains uncalibrated unless the caller requests WFDB's conventional200 counts/unit fallback. Missing samples become NaN only in this owned projection. */
export declare function wfdbPhysical(channel: WfdbChannelBlock, options?: {
    readonly useConventionalGain?: boolean;
}): WfdbPhysical;
/** Exact relative time from the lexical frame frequency; no wall time, timezone or annotation-frequency assumption. */
export declare function wfdbFrameTime(header: WfdbHeader, frame: bigint): {
    readonly numerator: bigint;
    readonly denominator: bigint;
};
