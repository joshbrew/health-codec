import type { SensoDecoderOptions, SensoDecoderStats, SensoFrame, SensoProtocol } from './types.js';
/** Newline-delimited TCP JSON. O(bytes),geometric retained buffer,owned frame bytes and no assumption about TCP/UTF8 boundaries.
 * Complete UDP packets use decodeSensoMessage directly. Errors latch until a new decoder is created;EOF requires a newline.
 */
export declare class SensoDecoder<P extends SensoProtocol = SensoProtocol> {
    #private;
    constructor(options: SensoDecoderOptions<P>);
    push(bytes: Uint8Array): readonly SensoFrame<P>[];
    finish(): void;
    stats(): SensoDecoderStats;
}
