import { type Prs1RecordWidths } from "./records.js";
import type { PhilipsPrs1Chunk, PhilipsPrs1Header } from "./types.js";
import type { PhilipsAsvReportProfile } from "./asv-report-types.js";
import type { PhilipsReportBatch, PhilipsReportKind } from "./report-types.js";
export declare function asvReportWidths(profile: PhilipsAsvReportProfile, h: PhilipsPrs1Header): Prs1RecordWidths;
export declare function decodeAsvReport<K extends PhilipsReportKind, P extends PhilipsAsvReportProfile>(kind: K, profile: P, chunk: PhilipsPrs1Chunk, options: {
    maxRecords: number;
    maxSettings: number;
}): PhilipsReportBatch<K, P>;
