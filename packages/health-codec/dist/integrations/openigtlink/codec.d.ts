export type OpenIgtLinkErrorCode = "input" | "format" | "unsupported" | "capacity" | "checksum" | "truncated" | "failed" | "closed" | "busy" | "aborted" | "deadline" | "transport";
export declare class OpenIgtLinkError extends Error {
    readonly code: OpenIgtLinkErrorCode;
    /** Native connector setup may attach cleanup confirmation;pure byte decoding performs no cleanup. */
    readonly closeResult?: {
        readonly forced: boolean;
    };
    constructor(code: OpenIgtLinkErrorCode);
}
export interface OpenIgtLinkOptions {
    /** Default64MiB,0–256MiB. Body length is checked as uint64 before allocation. */ readonly maxBodyBytes?: number;
    /** Default1MiB,1byte–16MiB. */ readonly maxChunkBytes?: number;
    /** Default64,1–4096. Earlier completed messages survive a later fatal error. */ readonly maxMessagesPerPush?: number;
    /** Default256,0–4096; header-v2 metadata index budget. */ readonly maxMetadataEntries?: number;
    /** Default1MiB,0–16MiB; metadata header plus key/value bytes. */ readonly maxMetadataBytes?: number;
}
export interface OpenIgtHeader {
    /** Header1 belongs to protocol1/2; header2 adds protocol3 extended header/metadata. */ readonly version: 1 | 2;
    readonly type: string;
    readonly deviceName: string;
    /** Exact wire timestamp. Zero means unused; no host/measurement clock synchronization is asserted. */
    readonly timestamp: Readonly<{
        raw: bigint;
        seconds: number;
        fraction: number;
        used: boolean;
    }>;
    readonly bodyBytes: number;
    readonly crc64: bigint;
}
export interface OpenIgtMetadata {
    readonly key: string;
    readonly encoding: number;
    /** Exact native key/value byte views into the owned raw message. No implicit text decoding or duplicate-key collapse. */
    readonly keyBytes: Uint8Array;
    readonly valueBytes: Uint8Array;
}
export interface OpenIgtExtendedHeader {
    readonly size: number;
    readonly metadataHeaderBytes: number;
    readonly metadataBytes: number;
    readonly messageId: number;
    readonly raw: Uint8Array;
    readonly metadataHeader: Uint8Array;
    readonly metadata: readonly OpenIgtMetadata[];
}
export interface OpenIgtEnvelope {
    readonly header: OpenIgtHeader;
    readonly extended: OpenIgtExtendedHeader | null;
    /** One owned complete wire message; body/content/pixel/metadata bytes share its storage. */ readonly raw: Uint8Array;
    readonly body: Uint8Array;
    readonly content: Uint8Array;
}
export type OpenIgtTriple = readonly [number, number, number];
export type OpenIgtScalarType = 2 | 3 | 4 | 5 | 6 | 7 | 10 | 11;
export type OpenIgtPixelValues = Int8Array | Uint8Array | Int16Array | Uint16Array | Int32Array | Uint32Array | Float32Array | Float64Array;
export interface OpenIgtImage extends OpenIgtEnvelope {
    readonly kind: "image";
    readonly imageVersion: 1;
    readonly components: number;
    readonly scalarType: OpenIgtScalarType;
    readonly scalarName: "int8" | "uint8" | "int16" | "uint16" | "int32" | "uint32" | "float32" | "float64";
    readonly endian: "big" | "little";
    readonly coordinateSystem: "RAS" | "LPS";
    readonly size: OpenIgtTriple;
    /** Exact12 network-order float32 values,exposed in wire order: three axis triplets then position. No voxel-origin/center conversion,axis normalization or registration. */ readonly matrixColumnTriplets: Float32Array;
    readonly subvolume: Readonly<{
        offset: OpenIgtTriple;
        size: OpenIgtTriple;
    }>;
    /** Components fully interleaved; no RGB/complex/magnitude assumption. Subvolume only,not an assembled volume. */ readonly pixelBytes: Uint8Array;
    readonly valueCount: number;
}
export interface OpenIgtTransform extends OpenIgtEnvelope {
    readonly kind: "transform";
    /** Exact upper3x4 matrix in column-triplet order. The body supplies no RAS/LPS flag or source/target frame identity; do not infer them from a name. */ readonly matrixColumnTriplets: Float32Array;
}
export interface OpenIgtUnknown extends OpenIgtEnvelope {
    readonly kind: "unknown";
}
export type OpenIgtMessage = OpenIgtImage | OpenIgtTransform | OpenIgtUnknown;
export type OpenIgtBatch = {
    readonly status: "ok";
    readonly messages: readonly OpenIgtMessage[];
    readonly pendingBytes: number;
} | {
    readonly status: "error";
    readonly messages: readonly OpenIgtMessage[];
    readonly pendingBytes: 0;
    readonly error: OpenIgtLinkErrorCode;
};
/** CRC64/ECMA-182,init0/non-reflected/xor-out0. Two32-bit lanes avoid per-byte BigInt allocation. The 2KiB table is built once on demand. */
export declare function openIgtCrc64(input: Uint8Array): bigint;
/** Decode exactly one owned CRC-verified message. Input visible bytes are copied once; no scanner connection,modality inference,pixel conversion or volume assembly. */
export declare function decodeOpenIgtLink(input: Uint8Array, options?: OpenIgtLinkOptions): OpenIgtMessage;
/** Explicit optional pixel conversion to a new native-order typed array. All components stay interleaved; raw pixelBytes remain unchanged. No rescaling,color conversion,complex interpretation or coordinate transform. */
export declare function openIgtPixelValues(image: OpenIgtImage): OpenIgtPixelValues;
/** One decoder per ordered byte stream. Exact frame allocation after the bounded58-byte header; completed buffers are handed off,not repeatedly concatenated/copied. Fatal errors latch until reset. */
export declare function createOpenIgtLinkDecoder(options?: OpenIgtLinkOptions): Readonly<{
    push(input: Uint8Array): OpenIgtBatch;
    finish(): OpenIgtBatch;
    reset: () => void;
    stats(): Readonly<{
        pendingBytes: number;
        capacityBytes: number;
        expectedBytes: number;
        failed: boolean;
    }>;
}>;
