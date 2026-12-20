import {
  createPcOximetryDecoder,
  encodePcOximetryRequest,
  decodePcOximetryInfo,
  decodePcOximetryData,
} from "../pc-oximetry/codec.js";
import type { PcOximetryRequest } from "../pc-oximetry/codec.js";
import type { ViatomPfPodFrame } from "./types.js";
export type ViatomPfPodRequest = PcOximetryRequest;
/** Reviewed AA55 framing;family metadata is explicit. */
export function createViatomPfPodDecoder() {
  return createPcOximetryDecoder("pf-pod");
}
/** Finite query/stream/heartbeat vocabulary;no generic clock/reset/identity writer. */
export function encodeViatomPfPodRequest(
  operation: ViatomPfPodRequest,
  value?: boolean | number,
) {
  return encodePcOximetryRequest(operation, value);
}
/** Classic PF/POD selected INFO uses two software bytes,one hardware byte,then original name bytes. */
export function decodeViatomPfPodInfo(input: Uint8Array) {
  return decodePcOximetryInfo(input, "f0");
}
/** Full expected live fields and original raw/extensions;family mismatch is rejected. */
export function decodeViatomPfPodData(frame: ViatomPfPodFrame) {
  return decodePcOximetryData(frame, "pf-pod");
}
