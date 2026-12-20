import type { ClariusRawKind, ClariusRawOptions, ClariusRawHeader, ClariusRawFrame } from "./types.js";
export declare function fields(value: unknown, allowed: readonly string[]): Record<string, unknown>;
export declare function uint(value: unknown, min: number, max: number): number;
export declare function rawOptions<K extends ClariusRawKind>(value: ClariusRawOptions<K>): Readonly<{
    kind: K;
    maxFileBytes: number;
    maxFrameBytes: number;
    maxFrames: number;
    timeoutMs: number;
    closeTimeoutMs: number;
    signal: AbortSignal | undefined;
}>;
/** Decode exactly20 native header bytes. Sample width is authoritative for representation;
 * host kind validates width without asserting changed ID numbers or per-probe features. */
export declare function decodeClariusRawHeader(bytes: Uint8Array): ClariusRawHeader;
export declare function layout(header: ClariusRawHeader, o: ReturnType<typeof rawOptions>): Readonly<{
    payloadBytes: number;
    frameBytes: number;
    totalBytes: number;
}>;
export declare function rawFrame<K extends ClariusRawKind>(header: ClariusRawHeader, headerBytes: Uint8Array, bytes: Uint8Array, index: number, offset: number, kind: K): ClariusRawFrame<K>;
