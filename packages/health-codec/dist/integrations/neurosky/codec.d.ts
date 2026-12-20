import { type ThinkGearPacket, type ThinkGearDecoderStats } from './models.js';
export declare const thinkGearInteger: (n: number, min: number, max: number) => number;
export declare function thinkGearBytes(bytes: Uint8Array, max?: number): void;
/** Exact checksum-checked frame. Unknown/extended rows stay opaque; recognized rows must have their documented length. */
export declare function decodeThinkGearPacket(input: Uint8Array): ThinkGearPacket;
/** Fixed173-byte scratch state. feed returns consumed bytes; returning false from onPacket preserves the unconsumed transport suffix for the caller. */
export declare function createThinkGearDecoder(options?: {
    readonly corruption?: 'fail' | 'resync';
    readonly maxSyncBytes?: number;
}): Readonly<{
    stats: () => ThinkGearDecoderStats;
    reset(): void;
    feed(input: Uint8Array, onPacket: (packet: ThinkGearPacket) => boolean | void): number;
}>;
