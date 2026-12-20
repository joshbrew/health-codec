import type { SourceIdentity } from "../../core/index.js";
import type { BinaryFileSource, ImportErrorCode } from "../../files/binary.js";
export type AmtiErrorCode = Exclude<ImportErrorCode, "worker"> | "closed" | "busy" | "transport";
/** Diagnostics contain only a code and byte offset,never participant metadata or file paths. */
export declare class AmtiError extends Error {
    readonly code: AmtiErrorCode;
    readonly offset: number;
    constructor(code: AmtiErrorCode, offset?: number);
}
export type AmtiBsfInput = Uint8Array | Blob | BinaryFileSource;
/** Exact observed BSF105 profile. Not BSF100,an SDK transfer buffer or a device USB packet. */
export interface AmtiBsfOptions {
    readonly profile: "bsf105-968-948-le";
    readonly source: SourceIdentity;
    readonly signal?: AbortSignal;
    readonly batchRows?: number;
    readonly maxFileBytes?: number;
    readonly maxMemoryBytes?: number;
    readonly maxBatchBytes?: number;
    readonly maxInstruments?: number;
    readonly maxRows?: number;
    /** Whole setup/read operation deadline,including all header range reads. */
    readonly timeoutMs?: number;
    readonly closeTimeoutMs?: number;
}
/** Original native field names and scalar values. Fixed text is exact Latin1
 * through first NUL;no trimming,name reordering,date parsing or unit conversion. */
export interface AmtiBsfMainHeader {
    readonly size_header: 968;
    readonly num_of_plats: number;
    readonly num_of_instrs: number;
    readonly name: string;
    readonly test_date: string;
    readonly sub_dob: string;
    readonly weight: number;
    readonly height: number;
    readonly sex: string;
    readonly trl_num: number;
    readonly trl_lth: number;
    readonly zmth: number;
    readonly wtmth: number;
    readonly delayks: number;
    readonly trigmth: number;
    readonly trigchan: number;
    readonly pre_trig: number;
    readonly post_trig: number;
    readonly trigval: number;
    readonly rate: number;
    readonly protocol: string;
    readonly test_type: string;
    readonly cmnfl: string;
    readonly trldscfl: string;
    readonly test_by: string;
    /** Native flag only. The observed source reports stored imperial values even
     * for a metric display flag;this reader makes no physical-unit inference. */
    readonly units: number;
    /** Complete owned header bytes,including reserved bytes and string tails. */
    readonly raw: Uint8Array;
}
export interface AmtiBsfInstrumentHeader {
    readonly size_header: 948;
    readonly ser_num: number;
    readonly layout_num: number;
    readonly model: string;
    readonly num_chans: number;
    readonly tr_strt_chan: number;
    readonly tr_end_chan: number;
    readonly data_strt_chan: number;
    readonly data_end_chan: number;
    /** Original native dimensions/offsets;no conversion,rotation or origin shift. */
    readonly length: number;
    readonly width: number;
    readonly offset: readonly number[];
    /** All32 native entries retained,including unused slots;no slicing by total channel count. */
    readonly sens: readonly number[];
    readonly chans: readonly number[];
    readonly coord: readonly number[];
    readonly interdist: readonly number[];
    readonly ampgain: readonly number[];
    readonly extvoltage: readonly number[];
    readonly acqrange: readonly number[];
    readonly zero_period: number;
    readonly latency_period: number;
    readonly trigger_time: number;
    readonly end_time: number;
    readonly post_trig_time: number;
    readonly zero: readonly number[];
    readonly rate: number;
    readonly trig_val: number;
    readonly end_val: number;
    readonly raw: Uint8Array;
}
export interface AmtiBsfHeader {
    readonly profile: "bsf105-968-948-le";
    readonly version: 105;
    readonly main: AmtiBsfMainHeader;
    readonly instruments: readonly AmtiBsfInstrumentHeader[];
    readonly channels: number;
    /** Exact integer product of native trial length and rate. No per-row timestamps are manufactured. */
    readonly sampleCount: number;
    readonly dataOffset: number;
    /** Version prefix plus all original headers. Child raw views share this owned buffer. */
    readonly raw: Uint8Array;
}
export interface AmtiBsfBatch {
    readonly source: Readonly<SourceIdentity>;
    readonly header: AmtiBsfHeader;
    readonly rowStart: number;
    readonly rows: number;
    readonly shape: readonly [number, number];
    /** Original little-endian Float64 row-major values without calibration or conversion. */
    readonly values: Float64Array;
    readonly finite: Uint8Array;
    /** Owned bytes preserve exact IEEE754 payload bits,negative zero and nonfinites. */
    readonly raw: Uint8Array;
    readonly done: boolean;
}
export interface AmtiBsfFile {
    readonly source: Readonly<SourceIdentity>;
    readonly closed: boolean;
    /** Metadata does not consume samples. Parsed objects/vectors are frozen;raw byte snapshots remain caller-readable. */
    metadata(): AmtiBsfHeader;
    /** One exclusive cursor;null after finite EOF,without further source I/O. */
    read(): Promise<AmtiBsfBatch | null>;
    /** Cancels parser work;the external BinaryFileSource remains host-owned. */
    close(): Promise<{
        readonly forced: boolean;
        readonly hostSourceClosed: false;
    }>;
}
