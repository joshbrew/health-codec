import { type AstmDelimiters, type AstmField, type AstmRecord, type AstmMessage, type AstmApplicationLimits } from "./types.js";
/** One-to-one byte→character mapping, deliberately not TextDecoder('latin1')/Windows1252. */
export declare function astmByteText(input: Uint8Array): string;
/** Exact single-byte external text; refuses lossy Unicode truncation. */
export declare function astmTextBytes(text: string): Uint8Array;
/** Structural split only. Empty, absent and explicit field deletion remain different; unescape each component separately. */
export declare function astmField(record: AstmRecord, number: number): AstmField;
/** Escape expansion is opt-in. Unknown sequences default to preserve. Atellica's odd final hex nibble is explicit, and no instrument database sanitization is emulated. */
export declare function decodeAstmEscapes(text: string, d?: AstmDelimiters, options?: {
    readonly oddHex?: "reject" | "last-nibble";
    readonly unknown?: "preserve" | "reject";
}): string;
/** H...L application framing, independently of ETB/ETX/ENQ/EOT. Retains null records and all source delimiters.
 * A callback returning false stops immediately after L's CR; no following message is buffered or prefetched.
 */
export declare function createAstmMessageDecoder(options?: AstmApplicationLimits): Readonly<{
    stats: () => {
        receivedBytes: number;
        messages: number;
        pendingRecordBytes: number;
        pendingMessageBytes: number;
        pendingRecords: number;
        /** Allocated record scratch storage;zero after close. Not retained report heap. */
        capacityBytes: number;
    };
    /** Release incomplete application state; never modifies previously emitted messages. */
    close(): void;
    feed(input: Uint8Array, emit: (message: AstmMessage) => boolean | void): number;
    /** Explicit EOF check; partial records or H-without-L never silently become a complete report. */
    finish(): void;
}>;
/** Parse exactly one complete application message, never a whole link capture. */
export declare function parseAstmMessage(bytes: Uint8Array, options?: AstmApplicationLimits): AstmMessage;
