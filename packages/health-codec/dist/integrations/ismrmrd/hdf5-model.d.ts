import type { IsmrmrdHdf5NativeRecord, IsmrmrdHdf5Acquisition, IsmrmrdHdf5Waveform, IsmrmrdHdf5Image, IsmrmrdHdf5Array, IsmrmrdHdf5Text, IsmrmrdHdf5Response } from "./hdf5-types.js";
/** Decode an owned optional-backend response,not an HDF5 file. Input copied for public callers;native bridge may transfer an already owned body. */
export declare function decodeIsmrmrdHdf5Record(native: IsmrmrdHdf5NativeRecord, input: Uint8Array, options?: {
    /** Only pass a uniquely owned buffer that the caller relinquishes. Default false copies. */ takeOwnership?: boolean;
}): IsmrmrdHdf5Response;
export declare function decodeHdf5Owned(native: IsmrmrdHdf5NativeRecord, raw: Uint8Array): IsmrmrdHdf5Response;
/** Explicit typed logical values;no scaling,reconstruction or calibration. */
export declare function ismrmrdHdf5Values(record: IsmrmrdHdf5Acquisition | IsmrmrdHdf5Waveform | IsmrmrdHdf5Image | IsmrmrdHdf5Array): import("./types.js").IsmrmrdValues;
export declare function ismrmrdHdf5Trajectory(record: IsmrmrdHdf5Acquisition): Float32Array;
/** Strict opt-in text decode;fixed-string padding remains unless stripFinalNuls is selected. ASCII metadata rejects non-ASCII bytes. */
export declare function ismrmrdHdf5Text(record: IsmrmrdHdf5Text, options?: {
    stripFinalNuls?: boolean;
}): string;
