import type { WeartDecoderOptions, WeartDecoderStats, WeartFrame } from "./types.js";
/** Incremental '~'-terminated WEART stream. O(bytes),geometric buffer growth,no per-byte allocation.
 * Neither a TCP chunk nor a UTF-8 code point is assumed to coincide with a message boundary.
 * Malformed/truncated/over-capacity streams latch failure; construct a new decoder for a new stream.
 */
export declare class WeartDecoder {
    #private;
    constructor(options?: WeartDecoderOptions);
    push(bytes: Uint8Array): readonly WeartFrame[];
    finish(): void;
    stats(): WeartDecoderStats;
}
