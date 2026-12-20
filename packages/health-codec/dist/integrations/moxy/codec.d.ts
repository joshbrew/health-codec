import type { MoxyDecodeOptions, MoxyDecoderOptions, MoxyConverterDecoder, MoxyConverterFrame } from "./types.js";
/** Validate one complete Rev A converter frame. Copies raw bytes and all page
 * bytes; no receiver, port, radio, worker or backend is opened. Other ANT pages
 * remain raw. Throws MoxyError for input/framing errors. */
export declare function decodeMoxyConverterFrame(bytes: Uint8Array, options?: MoxyDecodeOptions): MoxyConverterFrame;
/** Fixed 20-byte partial buffer and at most 15 snapshotted assignments. No retained
 * frames/history. Suitable for a caller-owned module worker or bounded byte-session.
 * Feed arbitrary fragments and use its consumed-prefix return for backpressure. */
export declare function createMoxyConverterDecoder(options?: MoxyDecoderOptions): MoxyConverterDecoder;
