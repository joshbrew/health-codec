import type { BytePortErrorCode } from "../../local/ports.js";
import type { DatexPhysiology } from "./physiology-types.js";
/** Explicit layout selection; does not identify a connected monitor or its firmware. */
export type DatexProfile = "datex-dri-40byte";
export type DatexErrorCode = BytePortErrorCode | "format" | "checksum" | "capability";
export declare class DatexError extends Error {
    readonly code: DatexErrorCode;
    readonly name = "DatexError";
    constructor(code: DatexErrorCode);
}
export interface DatexDecodeOptions {
    readonly profile: DatexProfile;
    /** Default/max1490 = 40-byte header plus1450-byte data area. May lower to40. */
    readonly maxRecordBytes?: number;
    /** Default/max8 descriptors; may lower to0. */
    readonly maxSubrecords?: number;
}
export interface DatexDescriptor {
    readonly index: number;
    /** Native unsigned offset relative to the data area after the40-byte header. */
    readonly offset: number;
    readonly type: number;
    /** False at/after the native0xff end marker; original unused descriptors remain. */
    readonly active: boolean;
}
export interface DatexHeader {
    readonly length: number;
    readonly recordNumber: number;
    readonly driLevel: number;
    readonly plugId: number;
    /** Native unsigned r_time seconds; no timezone, receipt time or clock correction synthesized. */
    readonly timeSeconds: number;
    readonly reserved: readonly [number, number, number];
    readonly mainType: number;
    readonly descriptors: readonly DatexDescriptor[];
}
export interface DatexOpaqueSubrecord {
    readonly kind: "opaque";
    readonly descriptor: DatexDescriptor;
    /** Owned record view up to the next greater active offset / end of record. */
    readonly raw: Uint8Array;
}
export interface DatexWaveform {
    readonly kind: "waveform";
    readonly descriptor: DatexDescriptor;
    readonly name: DatexWaveformName;
    readonly raw: Uint8Array;
    readonly sampleCount: number;
    /** Native unsigned bits including unknown/reserved bits. */
    readonly status: number;
    readonly reserved: number;
    readonly gap: boolean;
    /** Owned signed native words in wire order, including invalid/control values. No scaling/filtering. */
    readonly samples: Int16Array;
    /** Exact little-endian sample bytes, sharing the owned record. */
    readonly sampleBytes: Uint8Array;
    /** Remaining bytes in the subrecord extent; not silently treated as more samples. */
    readonly trailing: Uint8Array;
}
export type DatexSubrecord = DatexOpaqueSubrecord | DatexWaveform | DatexPhysiology;
export interface DatexRecord {
    readonly profile: DatexProfile;
    /** One copied, owned, unescaped record without serial flags/checksum. */
    readonly raw: Uint8Array;
    readonly header: DatexHeader;
    readonly subrecords: readonly DatexSubrecord[];
    /** Leading bytes before the first active offset, or all data when no descriptor is active. */
    readonly prefix: Uint8Array;
}
export type DatexWaveformName = "ECG1" | "ECG2" | "ECG3" | "INVP1" | "INVP2" | "INVP3" | "INVP4" | "PLETH" | "CO2" | "O2" | "N2O" | "AA" | "AWP" | "FLOW" | "RESP" | "INVP5" | "INVP6" | "EEG1" | "EEG2" | "EEG3" | "EEG4" | "VOL" | "TONO_PRESS" | "SPI_LOOP_STATUS" | "ENT_100" | "EEG_BIS";
export type DatexSpecialValue = "invalid" | "not-updated" | "discontinuity" | "under-range" | "over-range" | "not-calibrated";
export interface DatexFrameOptions extends DatexDecodeOptions {
    /** Maximum records returned by one push; default64,max256. Overflow fails closed; no silent drops. */
    readonly maxFramesPerPush?: number;
    /** Maximum encoded bytes accepted in one push; default65536,max1048576. */
    readonly maxChunkBytes?: number;
}
export interface DatexSerialFrame {
    readonly record: DatexRecord;
    /** Verified additive checksum over unescaped record bytes; not a CRC. */
    readonly checksum: number;
    readonly encodedByteLength: number;
}
export interface DatexFramer {
    /** Incremental serial input. Supports split escapes and shared/repeated delimiters. No I/O or hidden polling. */
    push(chunk: Uint8Array): readonly DatexSerialFrame[];
    /** End input; truncated record/escape is an error. The framer then remains closed. */
    finish(): void;
    /** Discard owned partial data and end input; safe to repeat. */
    close(): void;
    stats(): {
        readonly bufferedBytes: number;
        readonly encodedByteLength: number;
        readonly closed: boolean;
    };
}
