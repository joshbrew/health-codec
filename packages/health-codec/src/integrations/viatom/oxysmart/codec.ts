import {
  createPcOximetryDecoder,
  encodePcOximetryRequest,
  decodePcOximetryInfo,
  decodePcOximetryData,
} from "../pc-oximetry/codec.js";
import type { PcOximetryRequest } from "../pc-oximetry/codec.js";
import type { ViatomOxySmartFrame } from "./types.js";
export type ViatomOxySmartRequest = PcOximetryRequest;
/** Reviewed AA55 framing;family metadata is explicit. */
export function createViatomOxySmartDecoder() {
  return createPcOximetryDecoder("oxysmart");
}
/** Finite query/stream/heartbeat vocabulary;no generic clock/reset/identity writer. */
export function encodeViatomOxySmartRequest(
  operation: ViatomOxySmartRequest,
  value?: boolean | number,
) {
  return encodePcOximetryRequest(operation, value);
}
/** OxySmart selected INFO uses two software bytes,one hardware byte,then original name bytes. */
export function decodeViatomOxySmartInfo(input: Uint8Array) {
  return decodePcOximetryInfo(input, "f0");
}
/** Full expected live fields and original raw/extensions;family mismatch is rejected. */
export function decodeViatomOxySmartData(frame: ViatomOxySmartFrame) {
  return decodePcOximetryData(frame, "oxysmart");
}
