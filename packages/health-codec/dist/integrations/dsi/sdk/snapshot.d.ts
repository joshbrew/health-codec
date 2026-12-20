import { type SourceIdentity } from "../../../core/index.js";
import { type DsiSdkMetadata, type DsiSdkChunk, type DsiSdkReading, type DsiSdkLimits } from "./types.js";
export declare function object(v: unknown, keys: readonly string[]): Record<string, unknown>;
export declare function integer(v: unknown, min: number, max: number): number;
export declare function list(v: unknown, min: number, max: number): unknown[];
export declare function source(v: unknown): Readonly<SourceIdentity>;
export declare function same(a: SourceIdentity, b: SourceIdentity): void;
export declare function limits(v?: DsiSdkLimits): Readonly<{
    maxSamples: number;
    maxValues: number;
    maxRetainedBytes: number;
}>;
/** Own one bounded native C string DTO; preserve NULL, empty and invalid UTF8 distinctly. */
export declare function snapshotDsiSdkText(input: import("./types.js").DsiSdkText, maximum?: number): Readonly<{
    bytes: null;
    utf8: null;
}> | Readonly<{
    bytes: Uint8Array<ArrayBuffer>;
    utf8: string | null;
}>;
/** Own complete native metadata once; original strings remain bytes even when invalid UTF8. */
export declare function validateDsiSdkMetadata(input: DsiSdkMetadata, expected?: SourceIdentity): Readonly<DsiSdkMetadata>;
/** Validate the borrowed batch without copying signal storage. Does not confer ownership. */
export declare function validateDsiSdkChunk(input: DsiSdkChunk, metadata: DsiSdkMetadata, bounds?: DsiSdkLimits, previous?: number): DsiSdkChunk;
/** Own the original batch once; common projections share the resulting rows. */
export declare function snapshotDsiSdkChunk(input: DsiSdkChunk, metadata: DsiSdkMetadata, bounds?: DsiSdkLimits, previous?: number): DsiSdkReading;
