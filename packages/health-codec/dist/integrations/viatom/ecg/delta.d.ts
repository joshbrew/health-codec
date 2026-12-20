export interface ViatomDeltaOptions {
    /** Declared predictor lanes;not a rendered/derived lead count. */
    readonly channels: 1 | 4 | 8;
    /** Per push output cap in complete frames,default4096,max65536. No silent eviction. */
    readonly maxFramesPerPush?: number;
    /** Default/hard maximum65536 input bytes per push. */
    readonly maxInputBytes?: number;
}
export interface ViatomDeltaBlock {
    readonly codec: "delta8-mask16-v1";
    readonly channels: 1 | 4 | 8;
    readonly frames: number;
    readonly layout: "sample-interleaved";
    readonly values: Int16Array;
    /** Native0x7fff remains32767 and is marked,never replaced with a zero. */
    readonly invalid: Uint8Array;
    /** Only this input chunk;no implicit compressed or decoded history. */
    readonly raw: Uint8Array;
}
export interface ViatomDeltaDecoder {
    /** Snapshot/consume a chunk. Partial escapes/frames remain bounded internal state,not padded output. */
    push(input: Uint8Array): ViatomDeltaBlock;
    /** Mark end of this compressed stream;reject an incomplete escape/frame. Repeated finish is stable;further push rejects. */
    finish(): Readonly<{
        frames: number;
        inputBytes: number;
    }>;
    /** Discard state explicitly for a new independently framed stream;never call between ordinary chunks. */
    reset(): void;
    stats(): Readonly<{
        frames: number;
        inputBytes: number;
        pending: boolean;
        failed: boolean;
        ended: boolean;
    }>;
}
/** Original bounded decoder for declared Viatom delta8/mask16 predictor grammar.
 * O(input+output),fixed predictor state,no per-byte arrays or native dependency.
 * Multi-lane:80+mask then signed deltas/absolute16 by mask,or a complete group of signed deltas.
 * Single-lane:80=absolute16,7F=positive extended delta,81=negative extended delta.
 */
export declare function createViatomDeltaDecoder(options: ViatomDeltaOptions): ViatomDeltaDecoder;
