import { type Hl7Message } from "../../clinical/hl7-v2.js";
import { type PcdReport, type PcdParseOptions } from "./types.js";
/** PCD-01/DEC10 projection from one complete ER7 body. Optional historical versions are explicit;unknown native segments/fields survive. */
export declare function parsePcdReport(input: Uint8Array | Hl7Message, inputOptions?: PcdParseOptions): PcdReport;
