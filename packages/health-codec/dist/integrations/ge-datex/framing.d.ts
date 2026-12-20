import { type DatexFrameOptions, type DatexFramer, type DatexSerialFrame } from "./types.js";
/** Incremental bounded serial deframer. Additive checksum,strict7d5d/7d5e escaping; no buffer history. */
export declare function createDatexDecoder(config: DatexFrameOptions): {
    feed(chunk: Uint8Array, emit: (frame: DatexSerialFrame) => boolean | void): number;
    finish(): void;
    close: () => void;
    stats: () => {
        pendingBytes: number;
        bufferedBytes: number;
        encodedByteLength: number;
        frames: number;
        serialBytes: number;
        closed: boolean;
    };
};
/** Collect one bounded caller-owned batch over the same demand-driven decoder used by native feeds. */
export declare function createDatexFramer(config: DatexFrameOptions): DatexFramer;
