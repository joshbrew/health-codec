import { type NoninFormat, type NoninPacket, type NoninDiagnostics } from "./types.js";
export declare function noninInteger(n: number, min: number, max: number): number;
/** Decode exactly one complete OEM III Rev J packet. Copies input; validates every frame, checksum and SYNC phase.
 * Format1 has no checksum. Reserved floating bytes and unused high bits are retained, not reinterpreted as battery/timer data.
 */
export declare function decodeNoninPacket<const F extends NoninFormat>(format: F, input: Uint8Array): NoninPacket<F>;
/** Fixed 130-byte maximum assembly state. Initial connection can join mid-packet; no partial packet is emitted.
 * A callback returning false stops immediately after that packet; feed returns consumed input bytes for bounded backpressure.
 * Default fail is terminal after synchronization. Explicit resync drops the entire incomplete packet and searches for a checked SYNC frame.
 */
export declare function createNoninDecoder<const F extends NoninFormat>(format: F, options?: {
    readonly corruption?: "fail" | "resync";
}): Readonly<{
    stats: () => NoninDiagnostics;
    feed(input: Uint8Array, onPacket: (packet: NoninPacket<F>) => boolean | void): number;
}>;
