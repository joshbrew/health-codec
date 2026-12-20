import type { ViatomSiDecoder } from "./types.js";
/** Independent bounded classic55 and A5 decoders,selected by explicit source characteristic provenance. */
export declare function createViatomSiDecoder(maxPayloadBytes?: number): ViatomSiDecoder;
/** Selected classic box-INFO1D with packet0 or A5 feed mask10. No arbitrary writer or automatic family fallback. */
export declare function encodeViatomSiRequest(command: 29 | 16, sequence: number, body?: Uint8Array): Uint8Array;
