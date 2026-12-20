import { type DatexDecodeOptions, type DatexRecord, type DatexSpecialValue } from "./types.js";
/** Internal provenance check for the common device; no structural cast is treated as decoded data. */
export declare function assertDatexRecord(value: unknown): asserts value is DatexRecord;
export declare const datexWaveformNames: readonly string[];
/** Recognize six pinned special words only. Undefined is unclassified, not a validity assertion. */
export declare function datexSpecialValue(word: number): DatexSpecialValue | undefined;
/** Strict already-deframed DRI record. No port setup, identification, requests or clock/scaling guesses. */
export declare function decodeDatexRecord(input: Uint8Array, config: DatexDecodeOptions): DatexRecord;
