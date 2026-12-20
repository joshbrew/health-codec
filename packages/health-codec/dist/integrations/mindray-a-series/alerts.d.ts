import type { MindrayAseriesObservationOptions } from "./observations-types.js";
import type { MindrayAseriesAlertReport } from "./alerts-types.js";
export declare const mindrayAseriesAlertVocabulary: Readonly<{
    phase: readonly ["tpoint", "start", "continue", "end", "update", "escalate", "de-escalate", "reset", "inactivation", "acknowledged"];
    state: readonly ["inactive", "active", "latched"];
    inactivation: readonly ["audio-paused", "audio-off", "alarm-paused", "alarm-off", "alert-acknowledged"];
    priority: readonly ["PN", "PL", "PM", "PH"];
    type: readonly ["SP", "ST", "SA"];
}>;
/** Explicit03.03.00 Ethernet ORU/R40 parser. Preserves native alert facets/correlation and repeated ST fields.
 * No alarm-state inference across reports,patient ownership,ACK,device configuration or transport I/O. */
export declare function parseMindrayAseriesAlerts(input: Uint8Array | import("../../clinical/hl7-v2.js").Hl7Message, options: MindrayAseriesObservationOptions): MindrayAseriesAlertReport;
