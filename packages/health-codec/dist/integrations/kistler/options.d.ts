import { type KistlerDatOptions } from "./types.js";
export declare function kistlerObject(v: unknown, keys: readonly string[]): Record<string, unknown>;
/** Inert data-only options snapshot. No source read, worker, SDK or download. */
export declare function validateKistlerDatOptions(input: KistlerDatOptions): Readonly<{
    profile: "observed-dll1-planar-f32-le";
    source: Readonly<import("../../core/source.js").SourceIdentity>;
    signal: AbortSignal | undefined;
    batchRows: number;
    maxRows: number;
    maxFileBytes: number;
    maxMemoryBytes: number;
    maxBatchBytes: number;
    timeoutMs: number;
    closeTimeoutMs: number;
}>;
