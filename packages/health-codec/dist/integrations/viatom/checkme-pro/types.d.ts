import type { ViatomCheckmeCalendar } from "../checkme/calendar.js";
/** Explicit Pro list dialect,not Checkme LE/Pod/Monitor autodetection. */
export type ViatomCheckmeProLogKind = "users" | "ecg" | "oximetry" | "temperature" | "sleep" | "blood-pressure" | "daily-check" | "pedometer" | "glucose";
/** Device-local u8 user ID from usr.dat. Never an app account/targetUserId;0 is preserved,not treated as a default. */
export type ViatomCheckmeProSelection<K extends ViatomCheckmeProLogKind = ViatomCheckmeProLogKind> = K extends "daily-check" | "blood-pressure" | "pedometer" | "glucose" ? {
    readonly kind: K;
    readonly deviceUserId: number;
} : {
    readonly kind: K;
    readonly deviceUserId?: never;
};
interface RawRow {
    readonly raw: Uint8Array;
}
interface CalendarRow extends RawRow {
    readonly calendar: ViatomCheckmeCalendar;
}
export interface ViatomCheckmeProUser extends RawRow {
    readonly kind: "users";
    readonly deviceUserId: number;
    /** NUL-terminated UTF8 display projection,with replacement for malformed UTF8. Spaces/BOM preserved;nameRaw retains all16 bytes. */
    readonly name: string;
    readonly nameRaw: Uint8Array;
    readonly iconCode: number;
    /** Native0/1 manufacturer sex code;unknown values retained. */
    readonly sexCode: number;
    /** Civil birth date in calendar shape with time00:00:00. No timezone/age inferred. */
    readonly birthDate: ViatomCheckmeCalendar;
    readonly weightRaw: number;
    readonly weightKg: number;
    readonly heightCm: number;
}
export interface ViatomCheckmeProEcgIndex extends CalendarRow {
    readonly kind: "ecg";
    /** Exact selected SDK civil recording filename;null when calendar.valid is false. No existence/ownership attestation. */
    readonly recordingName: string | null;
    /** Native1..4 internal I/II,external I/II;unknown values retained. */
    readonly measureMode: number;
    readonly resultCode: number;
    /** Native manufacturer result code0;not a recomputed diagnosis. */
    readonly normal: boolean;
    readonly voiceCode: number;
    readonly voice: boolean;
}
export interface ViatomCheckmeProOximetryRecord extends CalendarRow {
    readonly kind: "oximetry";
    readonly measureMode: number;
    readonly oxygenSaturation: number;
    readonly pulseRate: number;
    readonly perfusionIndexRaw: number;
    readonly perfusionIndexPercent: number;
    readonly resultCode: number;
    readonly normal: boolean;
}
export interface ViatomCheckmeProTemperatureRecord extends CalendarRow {
    readonly kind: "temperature";
    /** Native0 body/1 object;unknown values retained. */
    readonly measureMode: number;
    /** Unsigned little-endian16-bit tenths °C. Pro is not the LE Float32 temperature layout. */
    readonly temperatureRaw: number;
    readonly temperatureCelsius: number;
    readonly resultCode: number;
    readonly normal: boolean;
}
export interface ViatomCheckmeProSleepRecord extends CalendarRow {
    readonly kind: "sleep";
    /** Same native civil filename used to request the separate paired-point sleep body. */
    readonly recordingName: string | null;
    /** Four native bytes preserved unsigned. SDK1.3.9 exposes these bits as a signed Int;durationNativeInt keeps that interpretation. Unit not established. */
    readonly durationRaw: number;
    readonly durationNativeInt: number;
    /** Manufacturer documents seconds. Native u16;threshold is not supplied by the list. */
    readonly lowOxygenSeconds: number;
    readonly lowOxygenCount: number;
    readonly minimumOxygenSaturation: number;
    readonly meanOxygenSaturation: number;
    readonly resultCode: number;
    readonly normal: boolean;
}
export interface ViatomCheckmeProBloodPressureRecord extends CalendarRow {
    readonly kind: "blood-pressure";
    /** Native u16/u8 pressure values. No pressure unit/range/validity is inferred from this list contract. */
    readonly systolicRaw: number;
    readonly diastolicRaw: number;
    readonly pulseRate: number;
}
export interface ViatomCheckmeProDailyRecord extends CalendarRow {
    readonly kind: "daily-check";
    /** Native civil filename for the associated ECG body;does not embed the selected device user ID. */
    readonly recordingName: string | null;
    readonly heartRate: number;
    readonly ecgResultCode: number;
    readonly ecgNormal: boolean;
    readonly oxygenSaturation: number;
    readonly perfusionIndexRaw: number;
    readonly perfusionIndexPercent: number;
    readonly oxygenResultCode: number;
    readonly oxygenNormal: boolean;
    /** Original bytes13/14. 0/255 at13 selects special SDK BPI interpretations. No sentinel replacement in native fields. */
    readonly bloodPressureRaw: Uint8Array;
    readonly sdkBloodPressure: {
        readonly bpi: number;
        readonly diastolic: number;
        readonly systolic: number;
    };
    readonly bloodPressureResultCode: number;
    readonly voiceCode: number;
    readonly voice: boolean;
}
export interface ViatomCheckmeProPedometerRecord extends CalendarRow {
    readonly kind: "pedometer";
    readonly steps: number;
    readonly distanceRaw: number;
    readonly distanceKm: number;
    readonly averageSpeedRaw: number;
    /** Manufacturer sample labels km/s;preserve that label rather than silently correcting it. */
    readonly averageSpeedKmPerSecond: number;
    readonly energyRaw: number;
    readonly energyKcal: number;
    readonly fatRaw: number;
    readonly fatGrams: number;
    readonly durationSeconds: number;
    readonly reserved: Uint8Array;
}
export interface ViatomCheckmeProGlucoseRecord extends CalendarRow {
    readonly kind: "glucose";
    readonly glucoseMgDl: number;
    /**23 bytes unparsed by the inspected manufacturer parser. */
    readonly reserved: Uint8Array;
}
export interface ViatomCheckmeProRows {
    readonly users: ViatomCheckmeProUser;
    readonly ecg: ViatomCheckmeProEcgIndex;
    readonly oximetry: ViatomCheckmeProOximetryRecord;
    readonly temperature: ViatomCheckmeProTemperatureRecord;
    readonly sleep: ViatomCheckmeProSleepRecord;
    readonly "blood-pressure": ViatomCheckmeProBloodPressureRecord;
    readonly "daily-check": ViatomCheckmeProDailyRecord;
    readonly pedometer: ViatomCheckmeProPedometerRecord;
    readonly glucose: ViatomCheckmeProGlucoseRecord;
}
export type ViatomCheckmeProRow<K extends ViatomCheckmeProLogKind = ViatomCheckmeProLogKind> = ViatomCheckmeProRows[K];
export interface ViatomCheckmeProLogOptions<K extends ViatomCheckmeProLogKind = ViatomCheckmeProLogKind> {
    readonly profile: "checkme-pro-fixed-records-v1";
    readonly selection: ViatomCheckmeProSelection<K> & {
        readonly kind: K;
    };
    /** Whole-file checksum not established. This does not validate a radio envelope or source ownership. */
    readonly checksum: "preserve";
    /** Default4MiB,hard64MiB;checked before copying. */
    readonly maxBytes?: number;
    /** Default1000000,hard8000000 complete rows. No truncation/remainder skipping. */
    readonly maxRecords?: number;
}
export interface ViatomCheckmeProLogHeader<K extends ViatomCheckmeProLogKind = ViatomCheckmeProLogKind> {
    readonly profile: "checkme-pro-fixed-records-v1";
    readonly selection: ViatomCheckmeProSelection<K>;
    readonly fileName: string;
    readonly bytes: number;
    readonly records: number;
    readonly stride: number;
    readonly integrity: "unverified";
    /** List bytes do not authenticate which person owns a record. Host account IDs are never used to choose device IDs. */
    readonly ownership: "caller-selection-not-verified";
    readonly clockBasis: "record-index";
}
export interface ViatomCheckmeProLogBlock<K extends ViatomCheckmeProLogKind = ViatomCheckmeProLogKind> {
    readonly start: number;
    readonly count: number;
    readonly done: boolean;
    readonly records: readonly ViatomCheckmeProRow<K>[];
    readonly raw: Uint8Array;
}
export interface ViatomCheckmeProLog<K extends ViatomCheckmeProLogKind = ViatomCheckmeProLogKind> {
    readonly closed: boolean;
    metadata(): ViatomCheckmeProLogHeader<K>;
    bytes(): Uint8Array;
    /** One finite cursor. Default256,maximum4096 complete rows per call;EOF returns count0/done. No per-row objects until requested. */
    readBlock(count?: number): ViatomCheckmeProLogBlock<K>;
    close(): {
        readonly forced: false;
    };
}
export {};
