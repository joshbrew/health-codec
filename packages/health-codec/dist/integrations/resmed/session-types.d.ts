import type { SourceIdentity } from "../../core/index.js";
import type { EdfOwnedInput, EdfReading, EdfContainer } from "../../files/edf-device.js";
import type { EdfHeader } from "../../files/edf.js";
import type { ResmedCardItem, ResmedCardInspectOptions, ResmedCardInspection } from "./card.js";
import type { ResmedStrReading } from "./str.js";
import type { ResmedIdentificationReadOptions, ResmedIdentificationReading } from "./identification.js";
export interface ResmedSessionOptions extends ResmedCardInspectOptions {
    /** Exact indexed STR/backup path;never automatically select/merge backups. */
    readonly strPath: string;
    /** Host-confirmed full calendar date of STR record0. Must agree with printed header date;not a century guess. */
    readonly strStartDate: string;
    /** Required assertion of a common civil clock,not UTC or authenticated synchronization. Changes of device clock require separate runs. */
    readonly clock: "shared-device-local-civil";
    /** Exact detail paths. Default all indexed BRP/TCV/PLD/SAD/SA2/EVE/CSL,including empty entries as blocked evidence. */
    readonly paths?: readonly string[];
    /** Default JSON-if-present,otherwise TGT;if neither exists,null. false explicitly skips this additional reported-identity check. */
    readonly identificationPath?: string | false;
    readonly identification?: Omit<ResmedIdentificationReadOptions, "signal">;
    readonly fromRecord?: number;
    readonly toRecord?: number;
    /** Explicit boundary allowance,integer0..60seconds,default0. STR's minute resolution never enables hidden snapping. */
    readonly toleranceSeconds?: number;
    /** Whole collection deadline,default30000ms,hard300000ms;per-operation timeoutMs remains independent. */
    readonly operationTimeoutMs?: number;
    /** Default1024,hard10000 detail files;limits checked before any file opens. */
    readonly maxFiles?: number;
    /** Default366,hard4096 selected STR records;from/to permit a bounded slice of larger files. */
    readonly maxStrRecords?: number;
    /** Default8192,hard65536 aligned mask slots,including unresolved/sentinel endpoints. */
    readonly maxMaskSlots?: number;
    /** Default4096,hard65536 total EVE/CSL records. Numeric detail payloads are not read. */
    readonly maxEventRecords?: number;
    /** Conservative retained native byte accounting,default16MiB,hard128MiB;does not measure JavaScript object/heap overhead. */
    readonly maxNativeBytes?: number;
    /** Default65536,hard1000000 event/recording segments and resulting file-window links. */
    readonly maxAssociations?: number;
    /** Default1000000,hard10000000 interval candidate checks;bounds pathological overlapping windows. */
    readonly maxComparisons?: number;
}
export interface ResmedReportedSerial {
    readonly values: readonly string[];
    /** Exact standalone SRN= tokens in EDF recording identification;duplicates/empty values never select a winner. */
    readonly state: "present" | "missing" | "empty" | "ambiguous";
}
export type ResmedMaskSlotState = "closed" | "negative-sentinel" | "zero-boundary-unresolved" | "out-of-range" | "nonpositive-span";
export interface ResmedSessionMaskSlot {
    readonly recordIndex: number;
    readonly slotIndex: number;
    readonly onMinute: number;
    readonly offMinute: number;
    readonly state: ResmedMaskSlotState;
    readonly sessionId: string | null;
}
export interface ResmedSessionWindow {
    readonly id: string;
    readonly strRecordIndex: number;
    readonly slotIndex: number;
    readonly onMinute: number;
    readonly offMinute: number;
    /** Half-open offsets from report.clock.origin,not UNIX time or measured sleep duration. */
    readonly startSeconds: number;
    readonly endSeconds: number;
    readonly overlappingStrWindow: boolean;
    /** Files with at least one associated segment;ambiguous segments remain explicit in file evidence. Files are never merged/deduplicated. */
    readonly files: readonly string[];
}
export interface ResmedSessionRecordingOverlap {
    readonly kind: "BRP" | "TCV" | "PLD" | "SAD" | "SA2";
    readonly firstPath: string;
    readonly secondPath: string;
    readonly startSeconds: number;
    readonly endSeconds: number;
}
export interface ResmedSessionSegment {
    readonly kind: "recording" | "annotation";
    readonly startSeconds: number;
    readonly endSeconds: number;
    readonly status: "associated" | "ambiguous" | "overlap-only" | "unmatched";
    readonly sessionIds: readonly string[];
    /** For annotations,indices address the unchanged native file.records collection;timekeeping-only TALs are not emitted. */
    readonly recordIndex?: number;
    readonly signalIndex?: number;
    readonly annotationIndex?: number;
}
export type ResmedSessionFileIssue = "empty-file" | "header-calendar-conflict" | "header-calendar-unresolved" | "serial-unresolved" | "serial-conflict" | "str-clock-unresolved" | "discontinuous-numeric-recording" | "no-records" | "annotation-channel-missing" | "cleanup-unacknowledged";
export interface ResmedSessionFile {
    readonly file: ResmedCardItem;
    readonly source: Readonly<SourceIdentity>;
    readonly header: EdfHeader | null;
    readonly container: EdfContainer | null;
    readonly reportedSerial: ResmedReportedSerial | null;
    readonly filenameHeaderCalendar: ResmedCardInspection["filenameHeaderCalendar"];
    readonly status: "associated" | "partitioned" | "partial" | "ambiguous" | "unmatched" | "blocked";
    readonly issue: ResmedSessionFileIssue | null;
    readonly segments: readonly ResmedSessionSegment[];
    /** Complete original demanded event records;empty for header-only numeric files or blocked files. */
    readonly records: readonly EdfReading[];
    readonly close: {
        readonly forced: boolean;
    } | null;
}
export interface ResmedSessionReport {
    readonly kind: "resmed-session-report";
    readonly source: Readonly<SourceIdentity>;
    readonly clock: {
        readonly model: "host-declared-shared-device-local-civil";
        readonly origin: {
            readonly date: string;
            readonly time: "12:00:00";
        };
        readonly unit: "s";
        readonly toleranceSeconds: number;
    };
    readonly str: {
        readonly file: ResmedCardItem;
        readonly source: Readonly<SourceIdentity>;
        readonly header: EdfHeader;
        readonly container: EdfContainer;
        readonly reportedSerial: ResmedReportedSerial;
        readonly records: readonly ResmedStrReading[];
        readonly close: {
            readonly forced: boolean;
        };
        readonly clockIssue: "non-daily-or-discontinuous" | "header-date-or-noon-conflict" | "record-day-onset-conflict" | null;
    };
    readonly identification: ({
        readonly file: ResmedCardItem;
    } & ResmedIdentificationReading) | null;
    readonly unresolvedStrRecords: readonly {
        readonly recordIndex: number;
        readonly reason: "missing" | "ambiguous" | "different-sample-count";
    }[];
    readonly maskSlots: readonly ResmedSessionMaskSlot[];
    readonly sessions: readonly ResmedSessionWindow[];
    /** Same-family numeric payload intervals overlap. Both sources survive;no automatic winner or sample merge. */
    readonly recordingOverlaps: readonly ResmedSessionRecordingOverlap[];
    readonly files: readonly ResmedSessionFile[];
    /** Every selected eligible source collected with acknowledged cleanup. Unmatched/blocked evidence can still be complete. */
    readonly complete: boolean;
    /** False for any blocked/unmatched/partial/ambiguous file or same-family numeric overlap. */
    readonly allFilesAssociated: boolean;
    readonly counts: {
        readonly nativeBytes: number;
        readonly intervalChecks: number;
        readonly segments: number;
        readonly links: number;
    };
}
export interface ResmedSessionsConnection {
    readonly closed: boolean;
    readonly reading: ResmedSessionReport;
    metadata(): ResmedSessionReport;
    close(): Promise<void>;
}
export interface ResmedSessionsDeviceOptions {
    readonly source: SourceIdentity;
    /** Host-pinned,bounded collector. Resolve only after native cleanup;common readiness checks complete/close receipts and report source. */
    readonly load: (signal: AbortSignal) => Promise<ResmedSessionReport>;
}
/** Internal host bridge;all native ownership stays with card/open and canonical EDF owners. */
export interface ResmedSessionHost {
    readonly source: SourceIdentity;
    readonly inventory: readonly ResmedCardItem[];
    sourceFor(path: string): Readonly<SourceIdentity>;
    open(path: string, readPayload: boolean, maxHeaderBytes: number, signal: AbortSignal): Promise<EdfOwnedInput>;
    identification(path: string | undefined, options: ResmedIdentificationReadOptions): Promise<{
        readonly file: ResmedCardItem;
    } & ResmedIdentificationReading>;
}
