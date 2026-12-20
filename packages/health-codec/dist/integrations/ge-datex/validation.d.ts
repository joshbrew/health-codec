import { type DatexDecodeOptions } from "./types.js";
export declare function bounded(value: unknown, min: number, max: number): number;
export declare function fields(value: unknown, keys: readonly string[]): Record<string, unknown>;
export declare function options(value: DatexDecodeOptions, extra?: readonly string[]): {
    readonly o: Record<string, unknown>;
    readonly profile: "datex-dri-40byte";
    readonly maxRecordBytes: number;
    readonly maxSubrecords: number;
};
export declare function bytes(value: unknown): asserts value is Uint8Array;
/** Copy a bounded inert native-ID list; no accessor/custom iterator is evaluated. */
export declare function integers(value: unknown, min: number, max: number, limit?: number): readonly number[];
