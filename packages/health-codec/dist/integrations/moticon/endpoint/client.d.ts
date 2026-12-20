import { type MoticonEndpointOptions, type MoticonEndpointSession } from "./types.js";
/** Owns one authorized byte port through the existing cross-integration owner.
 * One demand envelope,no prefetch,history,proto dependency,discovery or writes. */
export declare function openMoticonEndpoint(input: MoticonEndpointOptions): Promise<MoticonEndpointSession>;
