import type { PhilipsPrs1Header, PhilipsPrs1Chunk } from "./types.js";
/** Shared bounded outer record framing for native reports/events. No semantic defaults,unknown fixed-size guessing or second container parser. */
export interface NativePrs1Record {
    readonly index: number;
    readonly code: number;
    readonly headerPairIndex: number | null;
    readonly payloadOffset: number;
    readonly length: number;
    readonly raw: Uint8Array;
    readonly data: Uint8Array;
}
/** Fixed interval bytes have no code prefix. Null is absence,never a synthetic vendor code. */
export interface NativePrs1Interval extends Omit<NativePrs1Record, "code" | "headerPairIndex"> {
    readonly code: null;
    readonly headerPairIndex: null;
}
export declare function nativePrs1Intervals(chunk: PhilipsPrs1Chunk, recordBytes: number, maxRecords: number): Generator<NativePrs1Interval>;
export type Prs1RecordWidths = ReadonlyMap<number, {
    readonly length: number;
    readonly index: number | null;
}>;
export declare function normalPrs1Pairs(h: PhilipsPrs1Header): Prs1RecordWidths;
export declare function nativePrs1Records(chunk: PhilipsPrs1Chunk, widths: Prs1RecordWidths, minimums: ReadonlyMap<number, number>, maxRecords: number, unknown?: "format" | "unsupported"): Generator<NativePrs1Record>;
