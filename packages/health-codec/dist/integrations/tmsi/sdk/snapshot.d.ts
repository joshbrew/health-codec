import { type SourceIdentity } from "../../../core/index.js";
import { type TmsiSdkMetadata, type TmsiSdkChunk, type TmsiSdkReading, type TmsiSdkLimits } from "./types.js";
export declare function sdkObject(value: unknown, keys: readonly string[]): Record<string, unknown>;
export declare function sdkInteger(v: unknown, min: number, max: number): number;
export declare function sdkArray(v: unknown, min: number, max: number): unknown[];
export declare function sdkSource(v: unknown): Readonly<SourceIdentity>;
export declare function sdkSameSource(a: SourceIdentity, b: SourceIdentity): void;
export declare function sdkLimits(v?: TmsiSdkLimits): Readonly<{
    maxSamples: number;
    maxValues: number;
    maxRetainedBytes: number;
}>;
/** Validate complete emitted-row ordering and provenance;no SDK imports,device inference or defaults for unknown model/mode. */
export declare function validateTmsiSdkMetadata(input: TmsiSdkMetadata, expectedSource?: SourceIdentity): Readonly<TmsiSdkMetadata>;
/** Own the original sample-major SampleData and every deinterleaved row once. Keeps all IEEE754 values exactly;no filtering,scaling,overflow repair,status decoding or inferred timestamps. */
export declare function snapshotTmsiSdkSampleData(input: TmsiSdkChunk, metadata: TmsiSdkMetadata, limits?: TmsiSdkLimits, previousSequence?: number): TmsiSdkReading;
