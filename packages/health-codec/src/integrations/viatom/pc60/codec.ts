import {
  createPcOximetryDecoder,
  encodePcOximetryRequest,
  decodePcOximetryInfo,
  decodePcOximetryData,
} from "../pc-oximetry/codec.js";
import type { PcOximetryRequest } from "../pc-oximetry/codec.js";
import type { ViatomPc60Frame } from "./types.js";
export type ViatomPc60Request = PcOximetryRequest;
/** Reviewed AA55 framing;family metadata is explicit. */
export function createViatomPc60Decoder() {
  return createPcOximetryDecoder("pc60");
}
/** Finite query/stream/heartbeat vocabulary;no generic clock/reset/identity writer. */
export function encodeViatomPc60Request(
  operation: ViatomPc60Request,
  value?: boolean | number,
) {
  return encodePcOximetryRequest(operation, value);
}
export function decodeViatomPc60Info(input: Uint8Array, format: "f0" | "0f") {
  return decodePcOximetryInfo(input, format);
}
/** Full expected live fields and original raw/extensions;family mismatch is rejected. */
export function decodeViatomPc60Data(frame: ViatomPc60Frame) {
  return decodePcOximetryData(frame, "pc60");
}
