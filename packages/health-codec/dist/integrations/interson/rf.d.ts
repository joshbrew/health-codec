import { type IntersonRfOptions, type IntersonRfFormat, type IntersonRfFrame } from "./types.js";
/** Decode one complete host-copied callback from the pinned Kitware SDK1/ArraySDK2 wrapper.
 * Explicit selection only,no native session or scanner control. Copy borrowed callback bytes before the producer
 * reuses them. On little-endian JS hosts the owned raw snapshot and signed samples share one allocation.
 * No PLUS uint8 RF truncation,source clock,physical geometry or variable native ABI is inferred. */
export declare function decodeIntersonRf<F extends IntersonRfFormat>(data: Uint8Array, input: IntersonRfOptions<F>): Extract<IntersonRfFrame, {
    format: F;
}>;
