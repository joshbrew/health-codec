/** Established ISMRMRD fixed-layout protocol, distinct from newer Yardl MRD. */
export declare class IsmrmrdError extends Error {
    readonly code: "input" | "version" | "message" | "datatype" | "bounds" | "truncated" | "unsupported" | "text" | "busy" | "closed" | "aborted" | "io" | "timeout";
    constructor(code: "input" | "version" | "message" | "datatype" | "bounds" | "truncated" | "unsupported" | "text" | "busy" | "closed" | "aborted" | "io" | "timeout");
}
export interface IsmrmrdOptions {
    /** C++ serialization is host-native; Python protocol IDs are LE. No wire byte-order marker exists. Default little; explicitly match the sender. */ readonly byteOrder?: "little" | "big";
    /** NDArray dimensions use native C size_t. Explicit width, default8; never guessed. */ readonly sizeTBytes?: 4 | 8;
    /** Entire message including ID/header/payload: default64MiB, maximum256MiB. */ readonly maxMessageBytes?: number;
    /** Per text/image attribute payload: default1MiB, maximum16MiB. */ readonly maxMetadataBytes?: number;
    /** Source packet ceiling: default64KiB, maximum16MiB. */ readonly maxChunkBytes?: number;
    /** NDArray rank: default16, maximum64. */ readonly maxDimensions?: number;
    /** Default false: a protocol CLOSE is required; unmarked EOF is truncated. */ readonly allowEof?: boolean;
    readonly signal?: AbortSignal;
}
export interface IsmrmrdEncodingCounters {
    readonly kspace_encode_step_1: number;
    readonly kspace_encode_step_2: number;
    readonly average: number;
    readonly slice: number;
    readonly contrast: number;
    readonly phase: number;
    readonly repetition: number;
    readonly set: number;
    readonly segment: number;
    readonly user: readonly number[];
}
export interface IsmrmrdAcquisitionHeader {
    readonly version: 1;
    readonly flags: bigint;
    readonly measurement_uid: number;
    readonly scan_counter: number;
    /** Native producer ticks,not UTC or nanoseconds. */ readonly acquisition_time_stamp: number;
    readonly physiology_time_stamp: readonly number[];
    readonly number_of_samples: number;
    readonly available_channels: number;
    readonly active_channels: number;
    /** Exact 16xuint64 masks. No channel-ID remapping. */ readonly channel_mask: readonly bigint[];
    readonly discard_pre: number;
    readonly discard_post: number;
    readonly center_sample: number;
    readonly encoding_space_ref: number;
    readonly trajectory_dimensions: number;
    readonly sample_time_us: number;
    /** Native LPS/isocenter mm coordinates; not voxel-origin or DICOM patient registration. */ readonly position: readonly number[];
    readonly read_dir: readonly number[];
    readonly phase_dir: readonly number[];
    readonly slice_dir: readonly number[];
    readonly patient_table_position: readonly number[];
    readonly idx: IsmrmrdEncodingCounters;
    readonly user_int: readonly number[];
    readonly user_float: readonly number[];
}
export interface IsmrmrdImageHeader {
    readonly version: 1;
    readonly data_type: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
    readonly flags: bigint;
    readonly measurement_uid: number;
    /** x,y,z; stored x fastest,then y,z,channels. */ readonly matrix_size: readonly number[];
    readonly field_of_view: readonly number[];
    readonly channels: number;
    readonly position: readonly number[];
    readonly read_dir: readonly number[];
    readonly phase_dir: readonly number[];
    readonly slice_dir: readonly number[];
    readonly patient_table_position: readonly number[];
    readonly average: number;
    readonly slice: number;
    readonly contrast: number;
    readonly phase: number;
    readonly repetition: number;
    readonly set: number;
    readonly acquisition_time_stamp: number;
    readonly physiology_time_stamp: readonly number[];
    readonly image_type: number;
    readonly image_index: number;
    readonly image_series_index: number;
    readonly user_int: readonly number[];
    readonly user_float: readonly number[];
    readonly attribute_string_len: number;
}
/** This header uses 8-byte alignment: flags offset8,40 totalbytes,including native padding. */
export interface IsmrmrdWaveformHeader {
    readonly version: 1;
    readonly flags: bigint;
    readonly measurement_uid: number;
    readonly scan_counter: number;
    readonly time_stamp: number;
    readonly number_of_samples: number;
    readonly channels: number;
    readonly sample_time_us: number;
    /** 0 ECG,1 pulseox,2 respiration,3/4 external; >=1024 custom. Interpretation/trigger channels require XML. */ readonly waveform_id: number;
}
interface IsmrmrdBase {
    readonly format: "ismrmrd";
    readonly id: number;
    readonly littleEndian: boolean;
    /** One exact owned message buffer. Payload/header views share it; no normalization. */ readonly raw: Uint8Array;
}
export interface IsmrmrdAcquisition extends IsmrmrdBase {
    readonly kind: "acquisition";
    readonly id: 1008;
    readonly header: IsmrmrdAcquisitionHeader;
    readonly headerRaw: Uint8Array;
    /** float32,dimension fastest then sample. */ readonly trajectory: Uint8Array;
    /** Complex float32 real/imag fastest,then sample,then channel. */ readonly data: Uint8Array;
}
export interface IsmrmrdImage extends IsmrmrdBase {
    readonly kind: "image";
    readonly id: 1022;
    readonly header: IsmrmrdImageHeader;
    readonly headerRaw: Uint8Array;
    /** Exact uint64 stream prefix,validated equal to native header uint32 length. */ readonly attributeLength: bigint;
    readonly attributes: Uint8Array;
    readonly data: Uint8Array;
}
export interface IsmrmrdWaveform extends IsmrmrdBase {
    readonly kind: "waveform";
    readonly id: 1026;
    readonly header: IsmrmrdWaveformHeader;
    readonly headerRaw: Uint8Array;
    /** uint32, sample fastest then channel; calibration/units are not inferred. */ readonly data: Uint8Array;
}
export interface IsmrmrdNDArray extends IsmrmrdBase {
    readonly kind: "ndarray";
    readonly id: 1030;
    /** Python serialization emits0;C++ emits the major version1. Both audited layouts are accepted unchanged. */
    readonly version: 0 | 1;
    readonly data_type: IsmrmrdImageHeader["data_type"];
    readonly dimensions: readonly bigint[];
    readonly sizeTBytes: 4 | 8;
    readonly data: Uint8Array;
}
export type IsmrmrdText = IsmrmrdBase & ({
    readonly kind: "config-file";
    readonly id: 1;
    readonly textBytes: Uint8Array;
} | {
    readonly kind: "config-text";
    readonly id: 2;
    readonly textBytes: Uint8Array;
} | {
    readonly kind: "header";
    readonly id: 3;
    readonly textBytes: Uint8Array;
} | {
    readonly kind: "text";
    readonly id: 5;
    readonly textBytes: Uint8Array;
});
export interface IsmrmrdClose extends IsmrmrdBase {
    readonly kind: "close";
    readonly id: 4;
}
export type IsmrmrdMessage = IsmrmrdAcquisition | IsmrmrdImage | IsmrmrdWaveform | IsmrmrdNDArray | IsmrmrdText | IsmrmrdClose;
/** Owned pull source. read returns 1..maxBytes bytes or null at EOF; it must honor signal/close and impose I/O deadlines. */
export interface IsmrmrdByteSource {
    read(maxBytes: number, signal?: AbortSignal): Promise<Uint8Array | null>;
    close(): Promise<void>;
}
export interface IsmrmrdRecording {
    readonly messages: AsyncIterableIterator<IsmrmrdMessage>;
    readonly closed: boolean;
    close(): Promise<void>;
    stats(): Readonly<{
        messages: number;
        receivedBytes: number;
        bufferedBytes: number;
        reading: boolean;
        closed: boolean;
    }>;
}
export type IsmrmrdValues = {
    readonly type: "uint16";
    readonly values: Uint16Array;
    readonly components: 1;
} | {
    readonly type: "int16";
    readonly values: Int16Array;
    readonly components: 1;
} | {
    readonly type: "uint32";
    readonly values: Uint32Array;
    readonly components: 1;
} | {
    readonly type: "int32";
    readonly values: Int32Array;
    readonly components: 1;
} | {
    readonly type: "float32";
    readonly values: Float32Array;
    readonly components: 1;
} | {
    readonly type: "float64";
    readonly values: Float64Array;
    readonly components: 1;
} | {
    readonly type: "complex64";
    readonly values: Float32Array;
    readonly components: 2;
} | {
    readonly type: "complex128";
    readonly values: Float64Array;
    readonly components: 2;
};
export {};
