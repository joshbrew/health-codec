import type { WeartFrame } from "./types.js";
/** Decode one already delimited message. Preserve its UTF-8 bytes, original text and extra JSON fields. */
export declare function decodeWeartMessage(input: string | Uint8Array, options?: {
    readonly maxFrameBytes?: number;
}): WeartFrame;
/** Internal framer path consumes an already owned snapshot rather than copying the payload again. */
export declare function decodeOwnedWeartMessage(bytes: Uint8Array): WeartFrame;
