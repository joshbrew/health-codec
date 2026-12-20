/** Independent read-only NIfTI-1/2 reader. No filesystem, decompressor, renderer or SDK imports. */
export declare class NiftiError extends Error {
    readonly code: "input" | "header" | "datatype" | "bounds" | "extensions" | "unsupported" | "geometry" | "scaling" | "closed" | "busy" | "aborted" | "io" | "compression" | "timeout";
    constructor(code: "input" | "header" | "datatype" | "bounds" | "extensions" | "unsupported" | "geometry" | "scaling" | "closed" | "busy" | "aborted" | "io" | "compression" | "timeout");
}
/** Exact NIfTI datatype information. Complex values are interleaved real/imaginary, colors interleaved RGB(A). */
export interface NiftiDatatype {
    readonly code: number;
    readonly name: string;
    readonly bitpix: number;
    readonly components: 1 | 2 | 3 | 4;
    readonly componentBytes: number;
    readonly kind: "integer" | "float" | "complex" | "color";
}
export declare const niftiDatatypes: Readonly<Record<number, NiftiDatatype>>;
export interface NiftiHeader {
    /** Owned exact 348/540 bytes, including unused fields. Never modified for normalization. */
    readonly raw: Uint8Array;
    readonly version: 1 | 2;
    readonly littleEndian: boolean;
    readonly storage: "single" | "pair";
    readonly datatype: NiftiDatatype;
    readonly bitpix: number;
    /** All eight native dim entries; NIfTI-2 int64 values remain bigint. */
    readonly dim: readonly bigint[];
    readonly shape: readonly bigint[];
    readonly voxelCount: bigint;
    readonly dataBytes: bigint;
    readonly dataOffset: bigint;
    readonly pixdim: readonly number[];
    readonly intent: {
        readonly code: number;
        readonly parameters: readonly number[];
        readonly name: string;
    };
    readonly scaling: {
        readonly slope: number;
        readonly intercept: number;
    };
    readonly calibration: {
        readonly min: number;
        readonly max: number;
    };
    readonly slice: {
        readonly start: bigint;
        readonly end: bigint;
        readonly code: number;
        readonly duration: number;
    };
    readonly timeOffset: number;
    /** Native unit bitmask; low 3 bits space, bits 3..5 time/frequency. No assumed seconds or mm. */
    readonly units: number;
    readonly dimInfo: number;
    readonly description: string;
    readonly auxiliaryFile: string;
    readonly qform: {
        readonly code: number;
        readonly quaternion: readonly number[];
        readonly offset: readonly number[];
        readonly qfac: number;
    };
    readonly sform: {
        readonly code: number;
        readonly rows: readonly (readonly number[])[];
    };
}
/** Parse only the native header. Analyze 7.5 and obsolete packed-binary datatype 1 are deliberately rejected.
 * No voxel allocation or bigint-to-number narrowing occurs here. */
export declare function parseNiftiHeader(input: Uint8Array): NiftiHeader;
export interface NiftiExtension {
    readonly code: number;
    readonly size: number;
    /** Includes native padding; payload byte order is extension-specific. */ readonly raw: Uint8Array;
}
/** Host-owned random-access source. read must return exactly length bytes, honor cancellation, and never fetch beyond that range.
 * openNifti owns and closes the source, including initialization failure. No path/URL discovery. */
export interface NiftiSource {
    readonly size: number;
    read(offset: number, length: number, signal?: AbortSignal): Promise<Uint8Array>;
    close(): Promise<void>;
}
/** Browser File/Blob adapter, reading only requested slices. close releases this adapter's reference;
 * Blob.arrayBuffer itself is not cancellable, so an in-flight slice is fenced on return. Gzip is not inferred or inflated. */
export declare function niftiBlobSource(blob: Blob): NiftiSource;
export interface NiftiOptions {
    readonly signal?: AbortSignal;
    /** Owned image source, explicitly required for ni1/ni2 pairs. */ readonly image?: NiftiSource;
    /** Default 8 MiB, maximum 64 MiB per raw voxel block. */ readonly maxReadBytes?: number;
    /** Header plus extensions/padding: default 1 MiB, maximum 16 MiB. */ readonly maxHeaderBytes?: number;
    /** Default 256, maximum 4096 opaque extension entries. */ readonly maxExtensions?: number;
}
export interface NiftiManifest {
    readonly format: "nifti";
    readonly header: NiftiHeader;
    readonly extensions: readonly NiftiExtension[];
    /** Exact owned header/extension/padding region. */ readonly headerBytes: Uint8Array;
    readonly imageSourceBytes: number;
    readonly maxReadBytes: number;
}
export interface NiftiRead {
    /** Linear voxel index, x varies fastest, then y,z,t and remaining dimensions. */ readonly start?: bigint;
    readonly count: number;
}
export interface NiftiBlock {
    readonly format: "nifti";
    readonly start: bigint;
    readonly count: number;
    readonly datatype: NiftiDatatype;
    readonly littleEndian: boolean;
    /** Owned exact stored bytes; no scaling, byte swapping or orientation change. */ readonly raw: Uint8Array;
}
export interface NiftiRecording {
    readonly manifest: NiftiManifest;
    readonly closed: boolean;
    readVoxels(request: NiftiRead): Promise<NiftiBlock>;
    close(): Promise<void>;
}
export declare function niftiLimit(v: number | undefined, def: number, max: number): number;
/** Open bounded metadata only, then explicitly read voxel ranges. Source sizes/offsets must fit safe JS file positions; header dimensions remain exact bigint. */
export declare function openNifti(source: NiftiSource, options?: NiftiOptions): Promise<NiftiRecording>;
export type NiftiValues = {
    readonly type: "uint8";
    readonly values: Uint8Array;
    readonly components: 1;
} | {
    readonly type: "rgb24";
    readonly values: Uint8Array;
    readonly components: 3;
} | {
    readonly type: "rgba32";
    readonly values: Uint8Array;
    readonly components: 4;
} | {
    readonly type: "int8";
    readonly values: Int8Array;
    readonly components: 1;
} | {
    readonly type: "int16";
    readonly values: Int16Array;
    readonly components: 1;
} | {
    readonly type: "uint16";
    readonly values: Uint16Array;
    readonly components: 1;
} | {
    readonly type: "int32";
    readonly values: Int32Array;
    readonly components: 1;
} | {
    readonly type: "uint32";
    readonly values: Uint32Array;
    readonly components: 1;
} | {
    readonly type: "int64";
    readonly values: BigInt64Array;
    readonly components: 1;
} | {
    readonly type: "uint64";
    readonly values: BigUint64Array;
    readonly components: 1;
} | {
    readonly type: "float32";
    readonly values: Float32Array;
    readonly components: 1;
} | {
    readonly type: "complex64";
    readonly values: Float32Array;
    readonly components: 2;
} | {
    readonly type: "float64";
    readonly values: Float64Array;
    readonly components: 1;
} | {
    readonly type: "complex128";
    readonly values: Float64Array;
    readonly components: 2;
};
/** Explicit owned typed copy. Preserves integer precision, NaN bits and interleaved complex/color components.
 * float128/complex256 retain raw bytes and throw unsupported here; JS has no portable binary128 typed array. */
export declare function niftiValues(block: NiftiBlock): NiftiValues;
/** Explicit numeric scaling, real/imaginary components separately. RGB(A), 64-bit integers and binary128 are not coerced.
 * A zero slope disables scaling (including intercept). Non-finite active coefficients throw instead of guessing. */
export declare function niftiScaledValues(block: NiftiBlock, header: NiftiHeader): Float64Array;
/** Row-major 4x4 voxel-index-to-native-world affine, explicitly selected. No preferred transform, flipping, resampling or unit conversion.
 * Invalid/non-finite geometry throws; unlike the reference helper, non-positive spacing is never replaced with 1. */
export declare function niftiAffine(header: NiftiHeader, form: "qform" | "sform"): readonly number[];
/** Exact x-fastest linear voxel index; one bigint coordinate per active dimension. */
export declare function niftiVoxelIndex(header: NiftiHeader, indices: readonly bigint[]): bigint;
