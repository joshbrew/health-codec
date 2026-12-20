import type { HealthEventBatch } from "../../api/types.js";
import type { GazepointBatch } from "./types.js";
/** The existing application event model, not a new Gazepoint event format.
 * CAL has no native timestamp: its clock is received-message order, never the previous gaze time or host UTC.
 * USER uses its own REC tick/time when present. Calibration/quality/native attributes remain under raw.
 * Live streams have no checked EOF, so done is always false; transport close is explicit.
 */
export declare function gazepointEvents(batch: GazepointBatch): HealthEventBatch<GazepointBatch>;
