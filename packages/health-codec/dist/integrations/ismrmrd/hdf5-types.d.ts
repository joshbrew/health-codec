import type { IsmrmrdAcquisitionHeader, IsmrmrdImageHeader, IsmrmrdWaveformHeader, IsmrmrdValues } from "./types.js";
export declare class IsmrmrdHdf5Error extends Error {
    readonly code: "input" | "schema" | "bounds" | "ambiguous-group" | "version" | "unsupported" | "busy" | "closed" | "aborted" | "io" | "timeout" | "backend" | "backend-missing" | "text";
    constructor(code: "input" | "schema" | "bounds" | "ambiguous-group" | "version" | "unsupported" | "busy" | "closed" | "aborted" | "io" | "timeout" | "backend" | "backend-missing" | "text");
}
export interface IsmrmrdHdf5Dataset {
    readonly path: string;
    readonly count: number;
}
export interface IsmrmrdHdf5NumericDataset extends IsmrmrdHdf5Dataset {
    /** File-order dimensions for one record,excluding dataset's leading record index. */ readonly shape: readonly number[];
    readonly dataType: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
}
export interface IsmrmrdHdf5Manifest {
    readonly format: "ismrmrd-hdf5";
    readonly group: string;
    readonly availableGroups: readonly string[];
    readonly acquisitions: IsmrmrdHdf5Dataset | null;
    readonly waveforms: IsmrmrdHdf5Dataset | null;
    readonly images: readonly (IsmrmrdHdf5NumericDataset & {
        readonly encoding: "ascii" | "utf-8";
    })[];
    readonly arrays: readonly IsmrmrdHdf5NumericDataset[];
    readonly texts: readonly {
        readonly path: string;
        readonly role: "xml" | "config" | "config_file";
        readonly encoding: "ascii" | "utf-8";
    }[];
    readonly unknown: readonly {
        readonly path: string;
        readonly kind: "group" | "dataset";
    }[];
    readonly backend: {
        readonly python: string;
        readonly h5py: string;
        readonly hdf5: string;
        readonly dynamicPlugins: false;
    };
}
export interface IsmrmrdHdf5Options {
    /** Exact absolute HDF5 group path;omission selects only when exactly one root group exists. */ readonly group?: string;
    /** Default8MiB,max64MiB for one acquisition/waveform/image/array logical data payload. */ readonly maxReadBytes?: number;
    /** Default1MiB,max16MiB for each XML/config/image attribute text. */ readonly maxMetadataBytes?: number;
    /** Uncompressed HDF5 chunk byte ceiling:default16MiB,max64MiB;separate from VLEN heap budget. */ readonly maxChunkBytes?: number;
    /** Maximum children per visited group:default256,max4096. */ readonly maxEntries?: number;
    /** Maximum numeric array rank:default16,max32. */ readonly maxDimensions?: number;
    readonly signal?: AbortSignal;
}
/** Bridge responses contain decoded logical HDF5 values in canonical little endian,not original compressed/on-disk bytes. */
export type IsmrmrdHdf5NativeRecord = {
    readonly path: string;
    readonly index: number;
    readonly partLengths: readonly number[];
} & ({
    readonly kind: "acquisition" | "waveform" | "acquisition-header" | "waveform-header" | "image-header";
} | {
    readonly kind: "image" | "array";
    readonly dataType: IsmrmrdImageHeader["data_type"];
    readonly shape: readonly number[];
} | {
    readonly kind: "text";
    readonly encoding: "ascii" | "utf-8";
});
interface Base {
    readonly format: "ismrmrd-hdf5";
    readonly path: string;
    readonly index: number;
    readonly littleEndian: true;
    /** Owned exact bridge payload. Header/payload views share it. Not file-storage or legacy wire bytes. */ readonly raw: Uint8Array;
    readonly native: IsmrmrdHdf5NativeRecord;
}
export interface IsmrmrdHdf5Acquisition extends Base {
    readonly kind: "acquisition";
    readonly header: IsmrmrdAcquisitionHeader;
    /** Canonical340-byte named-field header;file padding is not meaningful HDF5 data. */ readonly headerBytes: Uint8Array;
    readonly trajectory: Uint8Array;
    readonly data: Uint8Array;
}
export interface IsmrmrdHdf5Waveform extends Base {
    readonly kind: "waveform";
    readonly header: IsmrmrdWaveformHeader;
    /** Canonical40-byte named-field header,zero response padding. */ readonly headerBytes: Uint8Array;
    readonly data: Uint8Array;
}
export interface IsmrmrdHdf5Image extends Base {
    readonly kind: "image";
    readonly header: IsmrmrdImageHeader;
    readonly headerBytes: Uint8Array;
    readonly attributes: Uint8Array;
    readonly data: Uint8Array;
    /** channels,z,y,x from the stored HDF5 dimensions. */ readonly shape: readonly number[];
}
export interface IsmrmrdHdf5Array extends Base {
    readonly kind: "array";
    readonly dataType: IsmrmrdImageHeader["data_type"];
    readonly shape: readonly number[];
    readonly data: Uint8Array;
}
export interface IsmrmrdHdf5Text extends Base {
    readonly kind: "text";
    readonly encoding: "ascii" | "utf-8";
    /** VLEN bytes exclude HDF5's terminal NUL;fixed strings retain all declared padding. */ readonly data: Uint8Array;
}
export type IsmrmrdHdf5HeaderRecord = Base & {
    readonly headerBytes: Uint8Array;
} & ({
    readonly kind: "acquisition-header";
    readonly header: IsmrmrdAcquisitionHeader;
} | {
    readonly kind: "waveform-header";
    readonly header: IsmrmrdWaveformHeader;
} | {
    readonly kind: "image-header";
    readonly header: IsmrmrdImageHeader;
});
export type IsmrmrdHdf5Record = IsmrmrdHdf5Acquisition | IsmrmrdHdf5Waveform | IsmrmrdHdf5Image | IsmrmrdHdf5Array | IsmrmrdHdf5Text;
export type IsmrmrdHdf5Response = IsmrmrdHdf5Record | IsmrmrdHdf5HeaderRecord;
export type IsmrmrdHdf5Read = {
    readonly kind: "acquisition" | "waveform";
    readonly index: number;
} | {
    readonly kind: "image" | "array";
    readonly path: string;
    readonly index: number;
} | {
    readonly kind: "text";
    readonly path: string;
};
export type IsmrmrdHdf5Stream = {
    readonly kind: "acquisition" | "waveform";
    readonly start?: number;
    readonly count?: number;
} | {
    readonly kind: "image" | "array";
    readonly path: string;
    readonly start?: number;
    readonly count?: number;
};
export interface IsmrmrdHdf5Recording {
    readonly manifest: IsmrmrdHdf5Manifest;
    readonly closed: boolean;
    /** Reads only fixed named fields;never allocates a VLEN sample or attribute payload. */
    readAcquisitionHeader(index: number): Promise<Extract<IsmrmrdHdf5HeaderRecord, {
        kind: "acquisition-header";
    }>>;
    readWaveformHeader(index: number): Promise<Extract<IsmrmrdHdf5HeaderRecord, {
        kind: "waveform-header";
    }>>;
    readImageHeader(path: string, index: number): Promise<Extract<IsmrmrdHdf5HeaderRecord, {
        kind: "image-header";
    }>>;
    readAcquisition(index: number): Promise<IsmrmrdHdf5Acquisition>;
    readWaveform(index: number): Promise<IsmrmrdHdf5Waveform>;
    readImage(path: string, index: number): Promise<IsmrmrdHdf5Image>;
    readArray(path: string, index: number): Promise<IsmrmrdHdf5Array>;
    readText(path: string): Promise<IsmrmrdHdf5Text>;
    /** Actual tracked native VLEN high-water mark;does not represent all HDF5/Python/process memory. */ stats(): Promise<{
        readonly peakVlenBytes: number;
        readonly deniedVlenAllocations: number;
    }>;
    close(): Promise<void>;
}
export type IsmrmrdHdf5Values = IsmrmrdValues;
export {};
