import { type Hl7V2ErrorCode } from "./codec.js";
export interface MllpFrame {
    readonly raw: Uint8Array;
    /** View into the owned raw frame, excluding0x0b /0x1c0x0d. */ readonly payload: Uint8Array;
}
export type MllpBatch = {
    readonly status: "ok";
    readonly frames: readonly MllpFrame[];
    readonly pendingBytes: number;
} | {
    readonly status: "error";
    readonly frames: readonly MllpFrame[];
    readonly pendingBytes: 0;
    readonly error: Hl7V2ErrorCode;
};
export interface MllpOptions {
    /** Maximum payload bytes in one frame. Default 1 MiB; inclusive range 1 byte–16 MiB. */
    readonly maxMessageBytes?: number;
    /** Default 64 KiB; inclusive range 1 byte–1 MiB. Split larger host chunks before calling push. */
    readonly maxChunkBytes?: number;
    /** Default 64; inclusive range 1–4096 completed frames per push. Earlier frames survive a later capacity error. */
    readonly maxFramesPerChunk?: number;
}
/** Independent strict MLLP byte framer. No socket/listener, timeout/ACK policy, character set or clinical semantics is synthesized. */
export declare function createMllpDecoder(options?: MllpOptions): Readonly<{
    /** Complete frames before a later malformed block are returned even in an error batch. Process/persist them, then handle status/error explicitly; no ACK is ever sent. */
    push(input: Uint8Array): MllpBatch;
    finish(): MllpBatch;
    reset(): void;
    stats(): Readonly<{
        pendingBytes: number;
        capacityBytes: number;
        failed: boolean;
    }>;
}>;
/** Explicit framing only. A local write of this frame is not an application ACK or proof of persistence/clinical acceptance. */
export declare function encodeMllp(payload: Uint8Array, maxMessageBytes?: number): Uint8Array;
