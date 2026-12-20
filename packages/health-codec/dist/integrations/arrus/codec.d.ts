import type { UltrasoundHeader, UltrasoundLimits, UltrasoundFrame } from "./types.js";
export declare const ultrasoundDtypes: Readonly<{
    i16: 2;
    u16: 2;
    f32: 4;
    f64: 8;
    c64: 8;
    c128: 16;
}>;
export declare const ultrasoundMagic = "HCUA0001";
export declare function ultrasoundLimits(o?: UltrasoundLimits): Readonly<{
    maxMetadataBytes: number;
    maxSampleBytes: number;
    maxValues: number;
    maxDepth: number;
}>;
export declare function ultrasoundLengths(prefix: Uint8Array, o?: UltrasoundLimits): {
    metadata: number;
    samples: number;
};
/** Decode owned copies of native JSON and little-endian C-order bytes. This validates the bridge envelope, not the entire vendor metadata or physical acquisition. */
export declare function decodeUltrasoundFrame(metadata: Uint8Array, samples: Uint8Array, options?: UltrasoundLimits): UltrasoundFrame;
/** Internal stream path has already allocated exclusive owned buffers. */
export declare function ownFrame(metadata: Uint8Array, samples: Uint8Array, l: ReturnType<typeof ultrasoundLimits>): UltrasoundFrame;
export declare function checkedHeader(metadata: Uint8Array, n: number, l: ReturnType<typeof ultrasoundLimits>): UltrasoundHeader;
export declare function assembledFrame(metadata: Uint8Array, samples: Uint8Array, h: UltrasoundHeader): UltrasoundFrame;
/** Serialize a checked bridge envelope. Native/sample bytes are not reformatted, normalized or calibrated. */
export declare function encodeUltrasoundFrame(frame: UltrasoundFrame, options?: UltrasoundLimits): Uint8Array;
/** Owned scalar array in wire C order. Complex data returns interleaved real/imaginary scalars; an explicit iq axis remains an ordinary axis. No amplitude conversion or filtering. */
export declare function ultrasoundSamples(frame: UltrasoundFrame): Int16Array | Uint16Array | Float32Array | Float64Array;
