import { type TobiiProMetadata, type TobiiProStream, type TobiiProBatch, type TobiiProValue } from "./types.js";
import { type SourceIdentity } from "../../core/index.js";
export declare function tobiiProInteger(v: unknown, min?: number, max?: number): number;
export declare function tobiiProSelection(streams: readonly TobiiProStream[]): readonly any[];
/** Bounded snapshot without JSON numeric loss. Unknown SDK dictionary fields survive;classes/accessors/cycles reject. */
export declare function snapshotTobiiProValue(value: unknown, maxBytes?: number): TobiiProValue;
/** Validates selected SDK contract and exact host ownership;does not authenticate a device or infer model capability. */
export declare function validateTobiiProMetadata(input: unknown, serial: string, address: string, streams: readonly TobiiProStream[]): TobiiProMetadata;
/** Exact source callback dictionary shapes;invalid flags/NaN/off-display values remain raw. No eye averaging,filtering,clock repair or blink inference. */
export declare function snapshotTobiiProBatch<S extends TobiiProStream>(input: unknown, stream: S, source: SourceIdentity, maxRecords?: number, maxBytes?: number): TobiiProBatch<S>;
