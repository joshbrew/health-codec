import type { HealthEvent } from "../../api/types.js";
import { type RdaData, type RdaReading, type RdaFormat } from "./types.js";
/** Explicit channel-major display/processing projection using the vendor's native resolution multiplier.
 * Native samples/raw are unchanged. This is not a calibration or clinical validity assertion. */
export declare function rdaMicrovolts(data: RdaData<RdaFormat>): readonly Float64Array[];
/** One clock namespace per owner/epoch/block. Equal counter values across resets are not silently joined. */
export declare function rdaMarkerEvents(reading: RdaReading<RdaFormat>): readonly HealthEvent[];
