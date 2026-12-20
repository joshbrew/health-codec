import type { MrdHeader, MrdStreamItem, MrdNoiseCovariance } from "./model.js";
export declare class MrdError extends Error {
    readonly code: "input" | "format" | "version" | "schema" | "value" | "bounds" | "truncated" | "busy" | "closed" | "aborted" | "io" | "timeout";
    constructor(code: "input" | "format" | "version" | "schema" | "value" | "bounds" | "truncated" | "busy" | "closed" | "aborted" | "io" | "timeout");
}
export interface MrdTypedArrays {
    int8: Int8Array;
    uint8: Uint8Array;
    int16: Int16Array;
    uint16: Uint16Array;
    int32: Int32Array;
    uint32: Uint32Array;
    int64: BigInt64Array;
    uint64: BigUint64Array;
    float32: Float32Array;
    float64: Float64Array;
    complexfloat32: Float32Array;
    complexfloat64: Float64Array;
}
export type MrdNumericType = keyof MrdTypedArrays;
/** Native C-order shape and flat typed samples. Complex values are interleaved real/imaginary components. No axis reordering, reconstruction or rescaling. */
export interface MrdNumericArray<K extends MrdNumericType = MrdNumericType, S extends readonly bigint[] = readonly bigint[]> {
    readonly kind: "numeric";
    readonly type: K;
    readonly shape: S;
    readonly data: MrdTypedArrays[K];
    readonly components: K extends "complexfloat32" | "complexfloat64" ? 2 : 1;
}
export interface MrdObjectArray<T, S extends readonly bigint[] = readonly bigint[]> {
    readonly kind: "objects";
    readonly shape: S;
    readonly data: readonly T[];
}
/** Yardl date represented as exact days relative to1970-01-01. NDJSON additionally retains its lexical spelling; no JS Date/timezone conversion. */
export interface MrdDate {
    readonly daysSinceEpoch: bigint;
    readonly lexical?: string;
}
export interface MrdDateTime {
    readonly nanosecondsSinceEpoch: bigint;
    readonly lexical?: string;
}
export interface MrdOptions {
    /** Explicit format; no filename/transport sniffing or legacy ISMRMRD fallback. */ readonly format: "binary" | "ndjson";
    /** Exact pinned Mrd or separate MrdNoiseCovariance schema; default Mrd. */ readonly protocol?: "Mrd" | "MrdNoiseCovariance";
    /** Per emitted record / NDJSON line, default16MiB, maximum256MiB. */ readonly maxRecordBytes?: number;
    /** Typed-data allocations plus conservative object/token charges per record; default64MiB,max256MiB. Not a total RSS limit. */ readonly maxDecodedBytes?: number;
    /** Default1MiB,max16MiB. */ readonly maxSchemaBytes?: number;
    /** Per UTF8 string, default1MiB,max16MiB. */ readonly maxStringBytes?: number;
    /** Aggregate container entries/numeric elements/JSON tokens per record; default1048576,max8388608. */ readonly maxValues?: number;
    /** Source packet ceiling, default64KiB,max16MiB. */ readonly maxChunkBytes?: number;
    /** Array rank default16,max32. */ readonly maxDimensions?: number;
    /** Type/JSON nesting default64,max128. */ readonly maxDepth?: number;
    readonly signal?: AbortSignal;
}
export interface MrdByteSource {
    read(maxBytes: number, signal?: AbortSignal): Promise<Uint8Array | null>;
    close(): Promise<void>;
}
interface Base {
    /** Owned exact serialized bytes for this emitted portion; concatenate all record raw fields to recover consumed input. */ readonly raw: Uint8Array;
}
export type MrdRecord = Base & ({
    readonly kind: "schema";
    readonly format: "binary" | "ndjson";
    readonly protocol: "Mrd" | "MrdNoiseCovariance";
    readonly schema: string;
} | {
    readonly kind: "header";
    readonly data: MrdHeader | null;
} | {
    readonly kind: "data";
    readonly index: bigint;
    readonly data: MrdStreamItem;
} | {
    readonly kind: "noiseCovariance";
    readonly data: MrdNoiseCovariance;
} | {
    readonly kind: "end";
});
export interface MrdRecording {
    readonly messages: AsyncIterableIterator<MrdRecord>;
    readonly closed: boolean;
    close(): Promise<void>;
    stats(): Readonly<{
        records: number;
        receivedBytes: number;
        bufferedBytes: number;
        reading: boolean;
        closed: boolean;
    }>;
}
export {};
