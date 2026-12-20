import type { SourceIdentity } from "../../../core/index.js";
import { type BrainAccessSdkMetadata as Meta, type BrainAccessSdkChunk, type BrainAccessSdkReading, type BrainAccessSdkLimits } from "./types.js";
export declare function sdkObject(value: unknown, keys: readonly string[]): Record<string, unknown>;
export declare function sdkInteger(value: unknown, min: number, max: number): number;
export declare function sdkArray(value: unknown, min: number, max: number): unknown[];
export declare function sdkSource(value: unknown): Readonly<SourceIdentity>;
export declare function sdkSameSource(a: SourceIdentity, b: SourceIdentity): void;
/** Snapshot the observed3.6.1 callback row map and exact device identity. No native runtime/model capability lookup. */
export declare function validateBrainAccessSdkMetadata(input: Meta, expectedSource: SourceIdentity): Readonly<Meta>;
export declare function sdkLimits(input: BrainAccessSdkLimits): {
    maxSamples: number;
    maxValues: number;
    maxRetainedBytes: number;
};
/** Copy callback-owned arrays once,after validating every dtype/shape/source/budget. Preserve nonfinite signals and exact size_t words.
 * Copy native pointers inside the SDK callback before returning;this later JS snapshot cannot extend native pointer lifetimes. */
export declare function snapshotBrainAccessSdkChunk(input: BrainAccessSdkChunk, metadata: Readonly<Meta>, limits?: BrainAccessSdkLimits, previousSequence?: number): BrainAccessSdkReading;
