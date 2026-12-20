export interface MovesenseHeatshrinkOptions {
    /** Firmware's exact Heatshrink window exponent (4..15). This is not guessed from the device name. */
    readonly windowBits: number;
    /** Firmware's exact lookahead exponent (3..windowBits-1). */
    readonly lookaheadBits: number;
    /** Mandatory decompressed size bound; maximum 256 MiB. No allocation at this size up front. */
    readonly maxOutputBytes: number;
    /** Optional independently known uncompressed size. A mismatch throws; compressed transport size is not this value. */
    readonly expectedOutputBytes?: number;
    /** Default 16 MiB, maximum 256 MiB compressed input. */
    readonly maxInputBytes?: number;
    readonly signal?: AbortSignal;
}
/**
 * Independent Heatshrink bitstream decoder for a host-selected Movesense log compression contract.
 * MSB-first tags/literals/backreferences, zero-initialized history and overlapping copies follow Heatshrink.
 * No container/header removal or parameter detection. Returns owned bytes and requires SBEM0103/0112 output.
 * No checksum/end marker exists: zero byte-padding is accepted, and a truncation exactly on a token boundary
 * can be undetectable without an independently known output length. This is not a file-integrity certificate.
 * Synchronous bounded work; use a worker for large logs. Original compressed input is never changed.
 */
export declare function decodeMovesenseHeatshrink(input: Uint8Array, options: MovesenseHeatshrinkOptions): Uint8Array;
