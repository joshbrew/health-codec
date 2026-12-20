import { type EdfConnection, type EdfDeviceOptions, type EdfReading, type EdfContainer } from "../../files/edf-device.js";
import type { EdfHeader, EdfSignal, EdfRecord } from "../../files/edf.js";
import { resmedStrProfiles, type ResmedStrGroup, type ResmedStrRole } from "./str-profile.js";
/** One native EDF channel. Arrays alias the native record; no resampling, clipping, unit conversion or sentinel replacement.
 * `physical` uses the complete EDF affine calibration, including its offset; omitted when physical:false.
 */
export interface ResmedStrChannel<L extends string = string> {
    readonly signal: EdfSignal & {
        readonly label: L;
    };
    /** Zero-based occurrence of this exact label in the full header, not a treatment-mode selection. */
    readonly labelOccurrence: number;
    /** Signed16 counts: this connection pins EDF and rejects BDF before any records are read. */
    readonly digital: Int16Array;
    readonly physical?: Float64Array;
    readonly raw: Uint8Array;
}
/** Missing roles are absent. Every matching occurrence is retained in header order, even when aliases coexist. */
export type ResmedStrFields<G extends ResmedStrGroup> = Readonly<Partial<{
    [R in ResmedStrRole<G>]: readonly ResmedStrChannel<Extract<(typeof resmedStrProfiles)[G][R], readonly string[]>[number]>[];
}>>;
export type ResmedStrSchemaFields<G extends ResmedStrGroup> = Readonly<Partial<{
    [R in ResmedStrRole<G>]: readonly number[];
}>>;
export interface ResmedStrSchema {
    readonly groups: {
        readonly [G in ResmedStrGroup]: ResmedStrSchemaFields<G>;
    };
    readonly unrecognized: readonly number[];
    /** Includes unknown/annotation duplicates; no occurrence is automatically preferred. */
    readonly duplicateLabels: readonly {
        readonly label: string;
        readonly signalIndices: readonly number[];
    }[];
}
export interface ResmedStrRecord {
    readonly representation: "vendor-record-summary-not-waveform";
    readonly recordIndex: number;
    /** Printed EDF calendar and recording-relative onset only. No inferred century, zone, day date or repaired noon boundary. */
    readonly clock: {
        readonly startDate: string;
        readonly startTime: string;
        readonly recordDurationSeconds: number;
        readonly onsetSeconds: number;
        readonly onsetSource: EdfRecord["onsetSource"];
        readonly basis: "edf-local-calendar-and-recording-relative-seconds";
    };
    readonly mask: {
        /** The reference loader interprets raw on/off counts as minutes from device-local noon. We retain counts and sentinels; no intervals/epoch dates are synthesized. */
        readonly onOffReference: "raw-counts-referenced-to-unresolved-device-local-noon";
        readonly fields: ResmedStrFields<"mask">;
        /** Only checks unique on/off channel counts, not clinical validity, chronology or mask-event counts. */
        readonly alignment: "missing" | "ambiguous" | "different-sample-count" | "aligned";
    };
    readonly summary: {
        readonly respiration: ResmedStrFields<"respiration">;
        readonly pressure: ResmedStrFields<"pressure">;
    };
    /** Mode-specific roles coexist. Numeric flags, mode/comfort codes, sentinel values and duplicate PS occurrences stay uninterpreted. */
    readonly settings: ResmedStrFields<"settings">;
    /** Includes unknown signals and annotation channel bytes; all channels also remain in reading.raw. */
    readonly unmapped: readonly ResmedStrChannel[];
}
export interface ResmedStrReading {
    readonly source: EdfReading["source"];
    readonly data: ResmedStrRecord | null;
    readonly raw: EdfReading;
    readonly done: boolean;
}
export interface ResmedStrConnection {
    readonly closed: boolean;
    readonly ready: Promise<void>;
    metadata(): EdfHeader;
    container(): EdfContainer;
    /** Header-only label/index evidence, not a device/session authentication result. Returned metadata is independently mutable. */
    schema(): ResmedStrSchema;
    read(): Promise<ResmedStrReading>;
    close(): ReturnType<EdfConnection["close"]>;
}
export type ResmedStrOptions<Input = undefined> = Omit<EdfDeviceOptions<Input>, "events" | "format" | "id">;
export interface ResmedStrSummary<G extends "respiration" | "pressure"> {
    readonly representation: "vendor-record-summary-not-waveform";
    readonly recordIndex: number | null;
    readonly clock: ResmedStrRecord["clock"] | null;
    readonly fields: ResmedStrRecord["summary"][G];
    readonly done: boolean;
}
/** Selected STR layout on the one canonical EDF parser/owner. No payload is prefetched; one record is projected per demanded pull.
 * Host must select a known STR file. Exact labels organize evidence; absent/unknown labels do not trigger firmware guesses.
 * All metrics share one cursor. Use getProfile() for settings and all summaries from the same record.
 */
export declare function connectResmedStr<Input>(input: Input, inputOptions: ResmedStrOptions<Input>, signal: AbortSignal): ResmedStrConnection;
/** Familiar finite getProfile/getRespiration/getPressure over a host-pinned STR file. Each getter advances the same cursor.
 * getProfile returns the whole record; getPressure contains reported summary statistics, never live pressure or setting writes.
 * Full source/header/counts/annotations remain under raw and .api.connection(); no sleep/diagnosis/treatment getters are invented.
 */
export declare function resmedStrDevice<Input = undefined>(options: ResmedStrOptions<Input>): import("../../api/pull.js").PullDeviceDefinition<Input, ResmedStrConnection, ResmedStrReading, {
    profile: {
        read: (c: ResmedStrConnection) => Promise<ResmedStrReading>;
        select: (r: ResmedStrReading) => ResmedStrRecord | null;
    };
    respiration: {
        read: (c: ResmedStrConnection) => Promise<ResmedStrReading>;
        select: (r: ResmedStrReading) => ResmedStrSummary<"respiration">;
    };
    pressure: {
        read: (c: ResmedStrConnection) => Promise<ResmedStrReading>;
        select: (r: ResmedStrReading) => ResmedStrSummary<"pressure">;
    };
}>;
