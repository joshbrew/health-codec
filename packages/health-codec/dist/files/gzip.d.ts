import { type BinaryFileSource } from "./binary.js";
export interface GzipOptions {
    /** Default16MiB,hard128MiB,checked before reading compressed data. */
    readonly maxCompressedBytes?: number;
    /** Default64MiB,hard256MiB. Final ISIZE must fit before any output allocation. */
    readonly maxDecodedBytes?: number;
    /** Default1024,hard8192;declared and actual decoded/compressed ratio. */
    readonly maxExpansionRatio?: number;
}
export interface GzipMetadata {
    readonly kind: "gzip";
    readonly compressedBytes: number;
    readonly decodedBytes: number;
    /** Fixed original header/trailer bytes;full original wrapper stays in native container().raw. */
    readonly header: Uint8Array;
    readonly trailer: Uint8Array;
    readonly integrity: {
        readonly algorithm: "gzip-trailer-crc32-and-isize";
        readonly crc32: number;
        readonly size: number;
        readonly status: "matched";
    };
    /** Platform stream plus independently checked aggregate/final trailer. Not a general archive/member-boundary parser. */
    readonly memberLayout: "not-inferred";
}
/** Internal bounded container preparation,called only inside the canonical EDF owned-file initialization.
 * Retains original compressed bytes,allocates one size-checked output and validates the aggregate final trailer.
 * Platform gzip handles DEFLATE/header validation;no copied inflater,native addon or SDK is shipped.
 */
export declare function decodeGzip(input: Uint8Array | Blob | BinaryFileSource, options?: GzipOptions, signal?: AbortSignal): Promise<{
    metadata: GzipMetadata;
    raw: Uint8Array<ArrayBufferLike>;
    bytes: Uint8Array<ArrayBufferLike>;
}>;
