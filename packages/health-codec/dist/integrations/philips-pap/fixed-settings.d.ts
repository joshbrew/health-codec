import type { PhilipsFixedReportSettings, PhilipsHumidifier50, PhilipsHumidifier60 } from "./fixed-report-types.js";
export declare function fixedHumidifier50(raw: Uint8Array): PhilipsHumidifier50;
export declare function fixedHumidifier60(raw: Uint8Array): PhilipsHumidifier60;
/** Source offsets include record code;all offsets here exclude it. Bounded to the actual equipment-on record;no reference reads into the following record or hidden default pressure support. */
export declare function fixedReportSettings(fv: 2 | 3 | 4 | 5, raw: Uint8Array, budget: {
    remaining: number;
}): PhilipsFixedReportSettings;
