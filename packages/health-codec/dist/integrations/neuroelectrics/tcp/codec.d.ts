import { type NeuroelectricsTcpLayout, type NeuroelectricsTcpReadOptions, type NeuroelectricsTcpDecoder } from "./types.js";
export declare function tcpFields(v: unknown, keys: readonly string[]): Record<string, unknown>;
export declare function tcpInteger(v: unknown, min: number, max: number): number;
export declare function validateNeuroelectricsTcpLayout(input: NeuroelectricsTcpLayout): Readonly<NeuroelectricsTcpLayout>;
/** Headerless NIC stream decoder. Explicit frame width is authoritative: wrong widths cannot be detected or resynchronized from these bytes. */
export declare function createNeuroelectricsTcpDecoder(input: NeuroelectricsTcpLayout, options?: NeuroelectricsTcpReadOptions): NeuroelectricsTcpDecoder;
/** Exact documented ASCII trigger tag, with no terminator or implicit case change. Zero and signed-int32 minimum are outside the documented outbound range. */
export declare function encodeNeuroelectricsTcpMarker(code: number): Uint8Array;
