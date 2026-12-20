import { type RdaDecoderOptions, type RdaDecoder, type RdaFormat } from "./types.js";
export declare function rdaInteger(n: number, min: number, max: number): number;
/** Independent little-endian RDA parser, pinned to the vendor's public manual/header/client.
 * One 24-byte header and one checked-size message allocation. No unbounded concat/resync/output queue. */
export declare function createRdaDecoder(): RdaDecoder<"float32">;
export declare function createRdaDecoder<const F extends RdaFormat = "float32">(input: RdaDecoderOptions<F>): RdaDecoder<F>;
