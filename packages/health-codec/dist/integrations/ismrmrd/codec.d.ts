import { IsmrmrdError } from "./types.js";
import type { IsmrmrdOptions, IsmrmrdMessage, IsmrmrdAcquisitionHeader, IsmrmrdImageHeader, IsmrmrdWaveformHeader, IsmrmrdAcquisition, IsmrmrdImage, IsmrmrdWaveform, IsmrmrdNDArray, IsmrmrdText, IsmrmrdValues } from "./types.js";
export declare function fail(code: IsmrmrdError["code"]): never;
export declare function bound(v: number | undefined, def: number, max: number): number;
export declare function settings(o?: IsmrmrdOptions): Readonly<{
    littleEndian: boolean;
    sizeTBytes: 4 | 8;
    maxMessageBytes: number;
    maxMetadataBytes: number;
    maxChunkBytes: number;
    maxDimensions: number;
    allowEof: boolean;
}>;
export type Settings = ReturnType<typeof settings>;
/** Native340-byte packed header; values retained even if acquisition geometry/counters need producer-specific validation. */
export declare function parseIsmrmrdAcquisitionHeader(bytes: Uint8Array, littleEndian?: boolean): IsmrmrdAcquisitionHeader;
/** Native198-byte packed image header; directions/positions are not converted to a voxel affine. */
export declare function parseIsmrmrdImageHeader(bytes: Uint8Array, littleEndian?: boolean): IsmrmrdImageHeader;
/** Native40-byte waveform header,including alignment gaps before flags and after waveform_id. */
export declare function parseIsmrmrdWaveformHeader(bytes: Uint8Array, littleEndian?: boolean): IsmrmrdWaveformHeader;
/** Internal progressive framing plan: only bounded native prefixes are required before payload allocation. */
export declare function plan(bytes: Uint8Array, s: Settings): {
    prefix: number;
    total?: number;
};
/** Decode one exact established-protocol message; input is copied,including Node Buffer slices. No command/XML execution. */
export declare function decodeIsmrmrdMessage(input: Uint8Array, options?: IsmrmrdOptions): IsmrmrdMessage;
export declare function decodeOwned(raw: Uint8Array, s: Settings): IsmrmrdMessage;
/** Exact 1-based bit positions from the native enums,including position64. No 32-bit JS bitmask narrowing. */
export declare function ismrmrdFlag(flags: bigint, position: number): boolean;
/** Explicit UTF-8 decode only. NUL padding/terminators remain by default; stripFinalNuls is opt-in. Never parses XML or opens config filenames. */
export declare function ismrmrdText(message: IsmrmrdText, options?: {
    stripFinalNuls?: boolean;
}): string;
/** Explicit owned typed copy; byte-swaps components only, preserving NaN payloads and signed zero. No coil combination/calibration/magnitude reconstruction. */
export declare function ismrmrdValues(message: IsmrmrdAcquisition | IsmrmrdImage | IsmrmrdWaveform | IsmrmrdNDArray): IsmrmrdValues;
export declare function ismrmrdTrajectory(message: IsmrmrdAcquisition): Float32Array;
export declare function scalarValues(data: Uint8Array, code: IsmrmrdImageHeader["data_type"], le: boolean): IsmrmrdValues;
