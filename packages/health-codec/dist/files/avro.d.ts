import { type BinaryFileSource } from './binary.js';
/** Writer schema, including unknown attributes and logical-type annotations. No reader-schema resolution or logical coercion. */
export type AvroSchema = string | readonly AvroSchema[] | {
    readonly type: AvroSchema;
    readonly [attribute: string]: unknown;
};
export type AvroValue = null | boolean | number | bigint | string | Uint8Array | AvroValue[] | {
    [field: string]: AvroValue;
};
export interface AvroReadOptions {
    readonly signal?: AbortSignal;
    readonly maxFileBytes?: number;
    readonly maxHeaderBytes?: number;
    readonly maxBlockBytes?: number;
    readonly maxDecodedBlockBytes?: number;
    readonly maxRecords?: number;
    readonly maxBlockRecords?: number;
    /** Aggregate decoded nodes per block, including array items, map keys and primitive values. */
    readonly maxValues?: number;
    readonly maxDepth?: number;
    /** Host codec for deflate or optional codecs. Must enforce maxOutputBytes while inflating, not after unbounded allocation.
     * The Avro snappy payload includes its trailing big-endian CRC32, which the host must verify. */
    readonly decompress?: (codec: string, bytes: Uint8Array, context: {
        readonly maxOutputBytes: number;
        readonly signal?: AbortSignal;
    }) => Promise<Uint8Array>;
}
export type AvroEvent = {
    readonly type: 'header';
    readonly schema: AvroSchema;
    readonly schemaText: string;
    readonly codec: string; /** Native map entries as a null-prototype object, compatible with the common HTTP/socket wire codec. */
    readonly metadata: Readonly<Record<string, Uint8Array>>;
    readonly sync: Uint8Array;
} | {
    readonly type: 'block';
    readonly blockIndex: number;
    readonly firstRecordIndex: number;
    readonly offset: number;
    readonly records: readonly AvroValue[]; /** Exact encoded compressed payload, without count/length/sync. */
    readonly raw: Uint8Array;
};
/** Bounded platform inflater for required Avro raw-DEFLATE blocks. Optional codecs require an explicit host implementation. */
export declare function decompressAvro(codec: string, bytes: Uint8Array, context: {
    readonly maxOutputBytes: number;
    readonly signal?: AbortSignal;
}): Promise<Uint8Array>;
/** Async random-access OCF reader: Blob/range source avoids whole-file loading. One validated block is yielded per consumer pull.
 * int=number, long=bigint, float/double=number, bytes/fixed=owned Uint8Array; record/map have null prototypes.
 * Unions expose the selected value; schema and encoded block retain the branch discriminator. Logical types remain native.
 * null and deflate supported; no RPC/single-object encoding, reader-schema resolution, encryption or ZIP extraction. */
export declare function readAvro(input: Uint8Array | Blob | BinaryFileSource, options?: AvroReadOptions): AsyncGenerator<AvroEvent>;
