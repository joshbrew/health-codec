import { type Prs1RecordWidths } from "./records.js";
import type { PhilipsPrs1Chunk } from "./types.js";
import type { PhilipsReportKind, PhilipsReportProfile, PhilipsReportBatch } from "./report-types.js";
export type FixedReportProfile = Extract<PhilipsReportProfile, "f0v2" | "f0v3" | "f0v4" | "f0v5">;
/** Only explicit active source cases are admitted;commented-out/unknown fixed-size records never become zero-width defaults. */
export declare function fixedReportWidths(kind: PhilipsReportKind, profile: FixedReportProfile): Prs1RecordWidths;
export declare function decodeFixedReport<K extends PhilipsReportKind, P extends FixedReportProfile>(kind: K, profile: P, chunk: PhilipsPrs1Chunk, options: {
    maxRecords: number;
    maxSettings: number;
}): PhilipsReportBatch<K, P>;
