import type { SourceIdentity } from "../../../core/index.js";
export type ViatomEcgLogProfile = "er1-hr-3byte-v1" | "er2-analysis-32byte-v1";
export type ViatomEcgLogFamily<P extends ViatomEcgLogProfile> = P extends "er1-hr-3byte-v1" ? "er1" : "er2";
/** Explicit native file contracts;no filename-based selection or automatic native download. */
export type ViatomEcgLogOptions<P extends ViatomEcgLogProfile = ViatomEcgLogProfile> = P extends ViatomEcgLogProfile ? {
    readonly profile: P;
    readonly family: ViatomEcgLogFamily<P>;
    /** Exact caller-reviewed version byte. */
    readonly expectedVersion: number;
    /** Required acknowledgement:integrity bytes are preserved without a verified file checksum contract. */
    readonly checksum: "preserve";
    /** Default4MiB,hard64MiB;checked before copying input. */
    readonly maxBytes?: number;
    /** Default1,000,000,hard8,000,000 complete rows. No tail truncation. */
    readonly maxRecords?: number;
} & (P extends "er1-hr-3byte-v1" ? {
    readonly expectedMagic: number;
} : {
    readonly expectedMagic?: never;
}) : never;
export interface ViatomEr1HeartRateRecord {
    readonly profile: "er1-hr-3byte-v1";
    /** Source byte,including0/255;no undocumented invalid mask is invented. */
    readonly heartRate: number;
    /** Native motion byte,not acceleration or a unit-converted activity score. */
    readonly motion: number;
    /** Source byte2 bit7;remaining bits remain in flagsRaw and raw. */
    readonly vibration: boolean;
    readonly flagsRaw: number;
    /** View into this returned block's owned bytes;never into the reader's original file. */
    readonly raw: Uint8Array;
}
/** Device-supplied analysis flags,not recomputed clinical conclusions. Special words precede ordinary bit flags. */
export interface ViatomEr2Diagnosis {
    readonly status: "regular" | "poor-signal" | "short-recording" | "moving" | "flags";
    readonly isRegular: boolean;
    readonly isPoorSignal: boolean;
    readonly isLessThan30s: boolean;
    readonly isMoving: boolean;
    readonly isFastHr: boolean;
    readonly isSlowHr: boolean;
    readonly isIrregular: boolean;
    readonly isPvcs: boolean;
    readonly isHeartPause: boolean;
    readonly isFibrillation: boolean;
    readonly isWideQrs: boolean;
    readonly isProlongedQtc: boolean;
    readonly isShortQtc: boolean;
    readonly isStElevation: boolean;
    readonly isStDepression: boolean;
    /** Bits outside0..10 on ordinary flag words;special sentinel words report0 here and remain exact in result. */
    readonly unknownBits: number;
}
export interface ViatomEr2AnalysisRecord {
    readonly profile: "er2-analysis-32byte-v1";
    /** Full unsigned native32-bit result word,including high bits and special FFFFFFFF/FE/FD. */
    readonly result: number;
    readonly diagnosis: ViatomEr2Diagnosis;
    /** Native summary HR u16;not a sampled waveform or an inferred beat sequence. */
    readonly heartRate: number;
    /** Original unsigned words;units/scale are not established by this file audit. */
    readonly qrsRaw: number;
    readonly pvcsRaw: number;
    readonly qtcRaw: number;
    /** Original signed16 word at12;no mV conversion or threshold interpretation. */
    readonly stRaw: number;
    /** All32 bytes,including18 uninterpreted bytes at14..31. View into this block's owned bytes. */
    readonly raw: Uint8Array;
}
export type ViatomEcgLogRecord<P extends ViatomEcgLogProfile = ViatomEcgLogProfile> = P extends "er1-hr-3byte-v1" ? ViatomEr1HeartRateRecord : ViatomEr2AnalysisRecord;
export interface ViatomEcgLogHeader<P extends ViatomEcgLogProfile = ViatomEcgLogProfile> {
    readonly profile: P;
    readonly family: ViatomEcgLogFamily<P>;
    readonly fileVersion: number;
    readonly records: number;
    readonly stride: P extends "er1-hr-3byte-v1" ? 3 : 32;
    readonly header: Uint8Array;
    readonly trailer: Uint8Array;
    /** Native u32 duration seconds:ER1 trailer0,ER2 header10. Never recomputed or converted into per-row timestamps. */
    readonly recordingTimeSeconds: number;
    readonly magic: P extends "er1-hr-3byte-v1" ? number : null;
    readonly integrity: "unverified";
    readonly clockBasis: "record-index";
    readonly sampleRateHz: null;
}
export interface ViatomEcgLogBlock<P extends ViatomEcgLogProfile = ViatomEcgLogProfile> {
    readonly profile: P;
    readonly start: number;
    readonly count: number;
    readonly done: boolean;
    readonly records: readonly ViatomEcgLogRecord<P>[];
    readonly raw: Uint8Array;
}
export interface ViatomEcgLog<P extends ViatomEcgLogProfile = ViatomEcgLogProfile> {
    readonly closed: boolean;
    metadata(): ViatomEcgLogHeader<P>;
    /** Complete original file snapshot. */
    bytes(): Uint8Array;
    /** Sequential cursor,default256,max4096 rows. Repeated EOF returns an empty final block. */
    readBlock(count?: number): ViatomEcgLogBlock<P>;
    close(): {
        readonly forced: false;
    };
}
export type ViatomEcgLogReading<P extends ViatomEcgLogProfile = ViatomEcgLogProfile> = {
    readonly kind: "ecg-log";
    readonly source: SourceIdentity;
    readonly metadata: ViatomEcgLogHeader<P>;
    readonly block: ViatomEcgLogBlock<P>;
} | {
    readonly kind: "ecg-log-profile";
    readonly source: SourceIdentity;
    readonly metadata: ViatomEcgLogHeader<P>;
};
