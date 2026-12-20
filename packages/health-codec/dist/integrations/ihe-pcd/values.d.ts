import type { Hl7Delimiters } from "../../clinical/hl7-v2.js";
import type { PcdValue } from "./types.js";
export declare function observationValue(s: string, type: string, d: Hl7Delimiters, maxSamples: number): PcdValue;
