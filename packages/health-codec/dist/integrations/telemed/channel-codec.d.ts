import type { TelemedChannelOptions, TelemedChannelHeader } from "./channel-types.js";
export declare function fields(v: unknown, allowed: readonly string[]): Record<string, unknown>;
export declare function integer(n: unknown, min: number, max: number): number;
export declare const optionKeys: string[];
export declare function channelOptions(input?: TelemedChannelOptions): Readonly<{
    maxFileBytes: number;
    maxFrameBytes: number;
    maxHeaderBytes: number;
    maxFrames: number;
    timeoutMs: number;
    closeTimeoutMs: number;
    signal: AbortSignal | undefined;
}>;
export declare function prefix(bytes: Uint8Array, options: ReturnType<typeof channelOptions>): {
    native: Record<string, number>;
    headerBytes: number;
    frameBytes: number;
    totalBytes: number;
};
/** Parse exactly the complete CH0001 header. Unknown formats/bit widths are rejected,not guessed.
 * All native scalar/table values and the complete header bytes are preserved. No beamforming/rotation or clocks. */
export declare function decodeTelemedChannelHeader(input: Uint8Array, options?: TelemedChannelOptions): TelemedChannelHeader;
