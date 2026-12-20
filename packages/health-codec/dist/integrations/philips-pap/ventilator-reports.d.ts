import { type Prs1RecordWidths } from "./records.js";
import type { PhilipsPrs1Chunk, PhilipsPrs1Header } from "./types.js";
import type { PhilipsVentilatorReportProfile } from "./ventilator-report-types.js";
import type { PhilipsReportBatch, PhilipsReportKind } from "./report-types.js";
export declare function ventilatorReportWidths(profile: PhilipsVentilatorReportProfile, h: PhilipsPrs1Header): Prs1RecordWidths;
export declare function decodeVentilatorReport<K extends PhilipsReportKind, P extends PhilipsVentilatorReportProfile>(kind: K, profile: P, chunk: PhilipsPrs1Chunk, options: {
    maxRecords: number;
    maxSettings: number;
}): PhilipsReportBatch<K, P>;
