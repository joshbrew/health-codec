import {
  createPcOximetryDecoder,
  encodePcOximetryRequest,
  decodePcOximetryInfo,
  decodePcOximetryData,
} from "../pc-oximetry/codec.js";
import type { PcOximetryRequest } from "../pc-oximetry/codec.js";
import type { ViatomPc66Frame } from "./types.js";
export type ViatomPc66Request = PcOximetryRequest;
/** Reviewed AA55 framing;family metadata is explicit. */
export function createViatomPc66Decoder() {
  return createPcOximetryDecoder("pc66");
}
/** Finite query/stream/heartbeat vocabulary;no generic clock/reset/identity writer. */
export function encodeViatomPc66Request(
  operation: ViatomPc66Request,
  value?: boolean | number,
) {
  return encodePcOximetryRequest(operation, value);
}
/** PC-66B selected INFO uses two software bytes,one hardware byte,then original name bytes. */
export function decodeViatomPc66Info(input: Uint8Array) {
  return decodePcOximetryInfo(input, "f0");
}
/** Full expected live fields and original raw/extensions;family mismatch is rejected. */
export function decodeViatomPc66Data(frame: ViatomPc66Frame) {
  return decodePcOximetryData(frame, "pc66");
}
