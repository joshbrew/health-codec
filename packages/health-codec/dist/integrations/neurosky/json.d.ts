import { type ThinkGearJson, type ThinkGearConnectorMessage, type ThinkGearJsonFrame } from './models.js';
/** Safe finite native JSON,with depth/node caps and no accessors/prototype keys. No example is evaluated as JavaScript. */
export declare function validateThinkGearJson(value: unknown): asserts value is ThinkGearJson;
/** Sparse native messages remain sparse. No carry-forward state or null-to-zero sensor conversion. */
export declare function decodeThinkGearJson(text: string): ThinkGearConnectorMessage;
/** Validate expected telemetry fields on parsed native messages/history rows,retaining all native extensions. */
export declare function validateThinkGearMessage(value: unknown): ThinkGearConnectorMessage;
/** CR-delimited UTF-8 JSON frames,with a reusable bounded line buffer and exact text/bytes. CRLF/empty delimiters tolerated; binary socket framing is not guessed. */
export declare function createThinkGearJsonDecoder(options?: {
    readonly maxMessageBytes?: number;
}): Readonly<{
    stats: () => {
        pendingBytes: number;
        frames: number;
        framingWhitespaceBytes: number;
    };
    feed(input: Uint8Array, onFrame: (frame: ThinkGearJsonFrame) => boolean | void): number;
}>;
