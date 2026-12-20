import { type AstmFrame, type AstmSequence, type AstmWireEvent, type AstmReceiverAction, type AstmLinkStats } from "./types.js";
export declare const astmControls: Readonly<{
    STX: 2;
    ETX: 3;
    EOT: 4;
    ENQ: 5;
    ACK: 6;
    LF: 10;
    CR: 13;
    NAK: 21;
    ETB: 23;
}>;
export declare function astmInteger(n: number, min: number, max: number): number;
export declare function astmBytes(bytes: Uint8Array, max?: number): void;
/** External boundary encoder, not an analyzer command/order API. maxFrameTextBytes is an explicit text-byte budget, excludes7 framing bytes. */
export declare function encodeAstmFrame(sequence: AstmSequence, text: Uint8Array, ending?: "intermediate" | "final", maxFrameTextBytes?: number): Uint8Array;
/** Verifies all delimiters, text restrictions, sequence digit and checksum; retains exact source bytes. */
export declare function decodeAstmFrame(input: Uint8Array, maxFrameTextBytes?: number): AstmFrame;
/** At most maxFrameTextBytes+7 assembly bytes. No unbounded delimiter search, queues, timers or charset guesses.
 * false stops after an event; return value is consumed input bytes. A new STX interrupts an incomplete frame visibly.
 */
export declare function createAstmWireDecoder(options?: {
    readonly maxFrameTextBytes?: number;
}): Readonly<{
    stats: () => {
        receivedBytes: number;
        frames: number;
        invalidFrames: number;
        controls: number;
        pendingBytes: number;
        /** Allocated framing storage;zero after close. Not total report/native heap. */
        capacityBytes: number;
    };
    close(): void;
    feed(input: Uint8Array, emit: (event: AstmWireEvent) => boolean | void): number;
}>;
/** Receive-side stop-and-wait state machine. Produces reply bytes; never writes, starts a sender, sends orders, or claims durability.
 * Sequence restarts at1 after ENQ/EOT, independently of application H/L boundaries. Exact prior-frame duplicates are ACKed without replay.
 */
export declare function createAstmReceiver(): Readonly<{
    stats: () => AstmLinkStats;
    close(): void;
    receive(event: AstmWireEvent, options?: {
        readonly allowSession?: boolean;
    }): AstmReceiverAction;
}>;
