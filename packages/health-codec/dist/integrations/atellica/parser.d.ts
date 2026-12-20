import { type AstmMessage, type AstmApplicationLimits } from "../astm/types.js";
import type { AtellicaMessage, AtellicaResult } from "./models.js";
/** Internal projection of an already checked H...L message. Field strings/bytes/unknown records stay untouched. */
export declare function projectAtellicaMessage(original: AstmMessage): AtellicaMessage;
/** Atellica Rev12 external application message, not a raw link capture. No writes, date/unit conversion, patient binding or result filtering. */
export declare function parseAtellicaMessage(input: Uint8Array, options?: AstmApplicationLimits): AtellicaMessage;
/** All result records with message-local structural scope. Preserves comparator/qualitative values, preliminary/corrected/retransmitted/QC/calibration data and comment indices. */
export declare function atellicaResults(message: AtellicaMessage): readonly AtellicaResult[];
