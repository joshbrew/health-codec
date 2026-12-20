import { type MoticonEndpointDecoderOptions, type MoticonEndpointDecoder } from "./types.js";
export declare function endpointFields(input: unknown, keys: readonly string[]): Record<string, unknown>;
export declare function endpointLimits(input: MoticonEndpointDecoderOptions): Readonly<{
    profile: "opengo-guide-3.4-u16be";
    maxMessageBytes: number;
}>;
/** Independent exact u16BE framing only. Empty payloads and every metadata/control
 * envelope are preserved. No protobuf interpretation,resynchronization or writes. */
export declare function createMoticonEndpointDecoder(input: MoticonEndpointDecoderOptions): MoticonEndpointDecoder;
