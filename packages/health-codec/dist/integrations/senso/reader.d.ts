import type { SensoDecodeOptions, SensoFrame, SensoProtocol } from './types.js';
/** Internal owned-byte boundary also used by the newline framer. */
export declare function decodeOwnedSensoMessage<P extends SensoProtocol>(bytes: Uint8Array, options: SensoDecodeOptions<P>): SensoFrame<P>;
/** Decode one complete JSON packet. Original UTF8 bytes/text and unknown source fields survive;unsafe integers/duplicate keys reject. */
export declare function decodeSensoMessage<const P extends SensoProtocol>(input: string | Uint8Array, options: SensoDecodeOptions<P>): SensoFrame<P>;
