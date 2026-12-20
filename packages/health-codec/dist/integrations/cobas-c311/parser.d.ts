import { type AstmMessage, type AstmApplicationLimits } from "../astm/types.js";
import type { CobasC311Message, CobasC311ResultFields } from "./models.js";
/** Internal analyzer-to-host projection. Unknown records are scope barriers, never evidence for patient identity. */
export declare function projectCobasC311Message(original: AstmMessage): CobasC311Message;
/** Read-only c311 New Mode v1.3 application bytes (H through L), not a serial capture.
 * Preserves all fields, spaces, unknown records and bytes. No lossy escape expansion,
 * number/date/unit conversion, result filtering, order execution or patient binding.
 */
export declare function parseCobasC311Message(input: Uint8Array, options?: AstmApplicationLimits): CobasC311Message;
export interface CobasC311Result {
    readonly recordIndex: number;
    readonly patientRecordIndex: number;
    readonly orderRecordIndex: number;
    /** Outgoing O12 only. Unknown/repeated/empty values stay uninterpreted; no rack-based guessing. */
    readonly sampleKind: "patient" | "quality-control" | "uninterpreted";
    /** Native F=initial,C=rerun. Not the generic ASTM corrected/final vocabulary. */
    readonly run: "initial" | "rerun" | "uninterpreted";
    readonly native: CobasC311ResultFields;
    readonly commentRecordIndices: readonly number[];
    /** Source strings from R3's fourth component. Order test IDs use another layout.
     * No escape expansion, zero trimming, numeric conversion, assay catalog or clinical meaning. */
    readonly test: {
        readonly applicationCode: string | undefined;
        readonly dilution: string | undefined;
        readonly preDilution: string | undefined;
        readonly extraTokens: readonly string[];
        readonly extraComponents: readonly string[];
    };
}
/** Select every result, including QC, reruns, blank/overflow and qualitative values, from one report.
 * Rejects repeated R3 IDs instead of arbitrarily choosing a test; native records remain readable.
 */
export declare function cobasC311Results(message: CobasC311Message): readonly CobasC311Result[];
