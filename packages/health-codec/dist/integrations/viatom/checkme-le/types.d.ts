import type { ViatomCheckmeEcgDiagnosis } from "../checkme/ecg-types.js";
/** Native seven-byte civil date. No UTC offset,epoch or recording identity is inferred. */
export interface ViatomCheckmeLeCalendar {
    readonly year: number;
    readonly month: number;
    readonly day: number;
    readonly hour: number;
    readonly minute: number;
    readonly second: number;
    readonly valid: boolean;
}
export type ViatomCheckmeLeLogKind = "ecg" | "oximetry" | "daily-check" | "temperature";
interface RowBase {
    readonly calendar: ViatomCheckmeLeCalendar;
    readonly raw: Uint8Array;
}
export interface ViatomCheckmeLeEcgIndex extends RowBase {
    readonly kind: "ecg";
    /** Native1..4:internal I/II,external I/II;unknown codes retained. */
    readonly measureMode: number;
    /** Native0 is SDK smile/normal;not a recomputed diagnosis or validity mask. */
    readonly normalCode: number;
    readonly normal: boolean;
}
export interface ViatomCheckmeLeOximetryRecord extends RowBase {
    readonly kind: "oximetry";
    readonly measureMode: number;
    readonly oxygenSaturation: number;
    readonly heartRate: number;
    readonly perfusionIndexRaw: number;
    readonly perfusionIndexPercent: number;
    readonly normalCode: number;
    readonly normal: boolean;
}
export interface ViatomCheckmeLeDailyRecord extends RowBase {
    readonly kind: "daily-check";
    readonly heartRate: number;
    readonly ecgNormalCode: number;
    readonly ecgNormal: boolean;
    readonly oxygenSaturation: number;
    readonly perfusionIndexRaw: number;
    readonly perfusionIndexPercent: number;
    readonly oxyNormalCode: number;
    readonly oxyNormal: boolean;
}
export interface ViatomCheckmeLeTemperatureRecord extends RowBase {
    readonly kind: "temperature";
    /** IEEE754 little-endian source float,including NaN/infinity. Native bits remain exact separately. */
    readonly temperatureCelsius: number;
    readonly temperatureRawBits: number;
}
export type ViatomCheckmeLeRow<K extends ViatomCheckmeLeLogKind = ViatomCheckmeLeLogKind> = K extends "ecg" ? ViatomCheckmeLeEcgIndex : K extends "oximetry" ? ViatomCheckmeLeOximetryRecord : K extends "daily-check" ? ViatomCheckmeLeDailyRecord : ViatomCheckmeLeTemperatureRecord;
export interface ViatomCheckmeLeLimits {
    /** Acknowledge that these file layouts expose no established whole-file checksum. No guessed CRC or sentinel replacement. */
    readonly checksum: "preserve";
    /** Default4MiB,hard64MiB;checked before snapshot allocation. */
    readonly maxBytes?: number;
}
export interface ViatomCheckmeLeLogOptions<K extends ViatomCheckmeLeLogKind = ViatomCheckmeLeLogKind> extends ViatomCheckmeLeLimits {
    readonly profile: "checkme-le-fixed-records-v1";
    readonly kind: K;
    /** Default1000000,hard8000000 complete rows. Remainders are rejected. */
    readonly maxRecords?: number;
}
export interface ViatomCheckmeLeLogHeader<K extends ViatomCheckmeLeLogKind = ViatomCheckmeLeLogKind> {
    readonly profile: "checkme-le-fixed-records-v1";
    readonly kind: K;
    readonly bytes: number;
    readonly records: number;
    readonly stride: number;
    readonly integrity: "unverified";
    readonly clockBasis: "record-index";
}
export interface ViatomCheckmeLeLogBlock<K extends ViatomCheckmeLeLogKind = ViatomCheckmeLeLogKind> {
    readonly start: number;
    readonly count: number;
    readonly done: boolean;
    readonly records: readonly ViatomCheckmeLeRow<K>[];
    readonly raw: Uint8Array;
}
export interface ViatomCheckmeLeLog<K extends ViatomCheckmeLeLogKind = ViatomCheckmeLeLogKind> {
    readonly closed: boolean;
    metadata(): ViatomCheckmeLeLogHeader<K>;
    bytes(): Uint8Array;
    /** Finite sequential demand read,default256,max4096 rows. */
    readBlock(count?: number): ViatomCheckmeLeLogBlock<K>;
    close(): {
        readonly forced: false;
    };
}
export interface ViatomCheckmeLeRecordingOptions extends ViatomCheckmeLeLimits {
    readonly profile: "checkme-le-ecg-21-v1";
    /** Default native counts;documented calibration is(n*4033)/(32767*12*8). */
    readonly calibration?: "native-counts" | "documented-4033/3145632";
    /** Default1000000,hard8000000 waveform samples. */
    readonly maxSamples?: number;
}
export interface ViatomCheckmeLeRecordingHeader {
    readonly profile: "checkme-le-ecg-21-v1";
    readonly bytes: number;
    readonly header: Uint8Array;
    readonly integrity: "unverified";
    readonly heartRateBytes: number;
    readonly waveBytes: number;
    readonly heartRateSamples: number;
    readonly samples: number;
    readonly recordingSeconds: number;
    readonly documentedSampleRateHz: 500;
    readonly heartRateSampleRateHz: 1;
    readonly clockBasis: "sample-index";
    readonly calibration: "native-counts" | "documented-4033/3145632";
    readonly summary: {
        readonly heartRate: number;
        readonly stRaw: number;
        readonly stMillivolts: number;
        readonly qrsMilliseconds: number;
        readonly pvcs: number;
        readonly qtcMilliseconds: number;
        readonly diagnosis: ViatomCheckmeEcgDiagnosis;
        readonly measureMode: number;
        readonly filterMode: number;
        readonly qtMilliseconds: number;
    };
}
export interface ViatomCheckmeLeWave {
    readonly values: Int16Array;
    readonly millivolts: Float64Array | null;
    readonly raw: Uint8Array;
    readonly unit: "native-count";
    readonly sampleRateHz: 500;
    readonly clockBasis: "sample-index";
}
export interface ViatomCheckmeLeHeartRate {
    readonly values: Uint16Array;
    readonly invalid: Uint8Array;
    readonly raw: Uint8Array;
    readonly unit: "bpm";
    readonly sampleRateHz: 1;
    readonly clockBasis: "sample-index";
}
export interface ViatomCheckmeLeSampleBlock<T> {
    readonly start: number;
    readonly count: number;
    readonly done: boolean;
    readonly data: T;
}
export interface ViatomCheckmeLeRecording {
    readonly closed: boolean;
    metadata(): ViatomCheckmeLeRecordingHeader;
    bytes(): Uint8Array;
    /** Independent finite ECG cursor,default256,max4096. No waveform padding/truncation or decoded history. */
    readBlock(count?: number): ViatomCheckmeLeSampleBlock<ViatomCheckmeLeWave>;
    /** Independent finite1Hz u16 cursor. Only documented zero HR is marked invalid. */
    readHeartRateBlock(count?: number): ViatomCheckmeLeSampleBlock<ViatomCheckmeLeHeartRate>;
    close(): {
        readonly forced: false;
    };
}
export {};
