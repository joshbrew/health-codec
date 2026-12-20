import { type DatexProfile } from "./types.js";
import type { DatexPhysiologyRequestOptions, DatexWaveformRequestOptions, DatexEncodedRecord, DatexSerialSettings, DatexSerialEncodeOptions, DatexNativeRequest } from "./control-types.js";
/** Inert host UART settings; no serial backend is imported or configured here. */
export declare const datexSerialSettings: DatexSerialSettings;
/** Frame one native record. Sum unescaped record bytes before escaping the checksum itself.
 * Only the declared40..1490-byte record envelope is validated;this sends nothing and does not repair payloads. */
export declare function frameDatexRecord(input: Uint8Array, config: DatexSerialEncodeOptions): DatexEncodedRecord;
/** Native49-byte request plus canonical serial bytes. No calls,default subscriptions,retry or stop policy. */
export declare function encodeDatexPhysiologyRequest(input: DatexPhysiologyRequestOptions): DatexEncodedRecord;
/** Native72-byte request. IDs keep caller order; duplicate/accessor/sparse lists fail before encoding. */
export declare function encodeDatexWaveformRequest(input: DatexWaveformRequestOptions): DatexEncodedRecord;
/** Inspect one native request record,not a serial packet. Unknown field values and reserved bytes are retained.
 * The main decoder continues to expose request subrecords as opaque;this explicit view makes request interpretation opt-in. */
export declare function decodeDatexRequest(input: Uint8Array, config: {
    readonly profile: DatexProfile;
}): DatexNativeRequest;
