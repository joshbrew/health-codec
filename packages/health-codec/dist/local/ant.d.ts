/** ANT serial/USB framing only. No ANT+ network key,licensed device profile,channel negotiation or guessed health metrics. */
export interface AntFrame {
    readonly messageId: number;
    readonly payload: Uint8Array;
    readonly raw: Uint8Array;
}
export declare class AntFrameError extends Error {
    readonly code: 'input' | 'sync' | 'checksum' | 'truncated';
    constructor(code: 'input' | 'sync' | 'checksum' | 'truncated');
}
export declare function encodeAntFrame(messageId: number, payload: Uint8Array): Uint8Array;
/** Constant259-byte state,arbitrary chunk splits,strict checksum. Corruption fails visibly rather than silently skipping bytes or samples. */
export declare function createAntFrameDecoder(): {
    readonly pendingBytes: number;
    reset(): void;
    feed(chunk: Uint8Array, onFrame: (frame: AntFrame) => void): void;
    finish(): void;
};
