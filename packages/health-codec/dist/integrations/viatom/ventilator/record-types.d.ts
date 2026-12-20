import type { ViatomA5FileOptions, ViatomA5FileDownload } from "../file-transfer.js";
import type { ViatomVentilatorFrame } from "./types.js";
export interface ViatomVentilatorListRequest {
    /** Original device seconds, unsignedLE32. No implicit Date/timezone conversion. */
    readonly startTimeRaw: number;
    /** 1 daily (yyyyMMdd_day.stat); 2 single (yyyyMMdd_HHmmss.stat), documented as temporarily unused. */
    readonly recordType: 1 | 2;
}
export interface ViatomVentilatorRecord {
    /** Entire10-byte row including two unpublished bytes. */
    readonly raw: Uint8Array;
    readonly measureTimeRaw: number;
    readonly updateTimeRaw: number;
    readonly reservedRaw: Uint8Array;
    /** SDK subtracts host timezone; this reader keeps original seconds and does not guess a filename. */
    readonly clockBasis: "device-seconds-unspecified-epoch-zone";
}
export interface ViatomVentilatorRecordList {
    readonly kind: "record-list";
    readonly raw: Uint8Array;
    readonly startTimeRaw: number;
    readonly recordTypeRaw: number;
    readonly countRaw: number;
    /** Header bytes5..9, neither discarded nor interpreted. */
    readonly reservedRaw: Uint8Array;
    readonly records: readonly ViatomVentilatorRecord[];
    readonly clockBasis: "device-seconds-unspecified-epoch-zone";
    readonly extensions: Uint8Array;
}
export type ViatomVentilatorFileData = ViatomVentilatorRecordList | {
    readonly kind: "file-start";
    readonly raw: Uint8Array;
    readonly declaredBytesRaw: number;
    readonly sdkDeclaredBytes: number;
    readonly extensions: Uint8Array;
} | {
    readonly kind: "file-data" | "file-end";
    readonly raw: Uint8Array;
};
/** Same canonical bounded transfer engine as other A5 families, with source50/51/52 commands and native frames. */
export type ViatomVentilatorFileOptions = ViatomA5FileOptions<"ventilator", ViatomVentilatorFrame>;
export type ViatomVentilatorFileDownload = ViatomA5FileDownload<"ventilator", ViatomVentilatorFrame>;
export interface ViatomVentilatorStatisticsSummary {
    readonly duration: number;
    readonly usageDays: number;
    readonly moreThan4hDays: number;
    readonly meanSecond: number;
    readonly spont: number;
    readonly ahiCount: number;
    readonly aiCount: number;
    readonly hiCount: number;
    readonly oaiCount: number;
    readonly caiCount: number;
    readonly rearCount: number;
    readonly sniCount: number;
    readonly pbCount: number;
    readonly takeOffCount: number;
    readonly llTime: number;
}
export interface ViatomVentilatorStatisticsMetric<Scaled extends boolean = boolean> {
    /** Five complete unsignedLE32 words in original order. These are aggregate slots, not timed waveform points. */
    readonly raw: Uint32Array;
    /** Exact unsigned-word/divisor projection; preserves large raw values without SDK signed overflow. */
    readonly values: Float64Array;
    /** Source signedInt32 projection, with i2f rounding BEFORE float division for scaled fields. */
    readonly sdkValues: Scaled extends true ? Float32Array : Int32Array;
    readonly divisor: number;
    /** Manufacturer's selected report slot; no labels for other percentiles/slots are invented. */
    readonly reportIndex: number;
}
export interface ViatomVentilatorStatisticsMetrics {
    readonly pressure: ViatomVentilatorStatisticsMetric<true>;
    readonly ipap: ViatomVentilatorStatisticsMetric<true>;
    readonly epap: ViatomVentilatorStatisticsMetric<true>;
    readonly vt: ViatomVentilatorStatisticsMetric<false>;
    readonly mv: ViatomVentilatorStatisticsMetric<true>;
    readonly leak: ViatomVentilatorStatisticsMetric<true>;
    readonly rr: ViatomVentilatorStatisticsMetric<false>;
    readonly ti: ViatomVentilatorStatisticsMetric<true>;
    readonly ie: ViatomVentilatorStatisticsMetric<true>;
    readonly spo2: ViatomVentilatorStatisticsMetric<false>;
    readonly pr: ViatomVentilatorStatisticsMetric<false>;
    readonly hr: ViatomVentilatorStatisticsMetric<false>;
}
/** Reviewed SDK139 fixed314-byte statistics layout. No file checksum, native sample clock, or clinical validity is established. */
export interface ViatomVentilatorStatistics {
    readonly kind: "statistics";
    readonly layout: "sdk139-fixed314";
    readonly raw: Uint8Array;
    readonly fileVersionRaw: number;
    readonly fileTypeRaw: number;
    /** Entire15 unsignedLE32 fields at10..69. Durations/meanSecond/llTime are source seconds, spont source percent. Counts are not per-hour indices. */
    readonly summary: ViatomVentilatorStatisticsSummary;
    /** SDK treats those same32-bit fields as signed int, retained separately. */
    readonly sdkSummary: ViatomVentilatorStatisticsSummary;
    readonly metrics: ViatomVentilatorStatisticsMetrics;
    /** Original bytes2..9 and70..73. */
    readonly reservedRaw: Uint8Array;
    /** View of the owned raw suffix; does not allocate another file-sized copy. */
    readonly extensions: Uint8Array;
    readonly pressureUnit: "device-setting-required";
    readonly integrity: "not-established";
}
