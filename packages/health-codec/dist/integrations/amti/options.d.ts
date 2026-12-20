import { type AmtiBsfOptions } from "./types.js";
export declare function amtiObject(value: unknown, keys: readonly string[]): Record<string, unknown>;
/** Inert data-only snapshot;source identity comes from authorization,never participant text in the file. */
export declare function validateAmtiBsfOptions(input: AmtiBsfOptions): Readonly<{
    profile: "bsf105-968-948-le";
    source: Readonly<import("../../core/source.js").SourceIdentity>;
    signal: AbortSignal | undefined;
    batchRows: number;
    maxFileBytes: number;
    maxMemoryBytes: number;
    maxBatchBytes: number;
    maxInstruments: number;
    maxRows: number;
    timeoutMs: number;
    closeTimeoutMs: number;
}>;
