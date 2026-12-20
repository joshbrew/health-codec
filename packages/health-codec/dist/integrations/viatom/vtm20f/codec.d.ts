import type { ViatomVtm20fFrame, ViatomVtm20fData } from "./types.js";
/** SourceFE/u8-total-length;fixed255-byte maximum scratch,no speculative resync/checksum. */
export declare function createViatomVtm20fDecoder(maxFrameBytes?: number): {
    readonly bufferedBytes: number;
    reset(): void;
    finish(): {
        frames: number;
    };
    push(input: Uint8Array): readonly ViatomVtm20fFrame[];
};
/** Complete source fields/float projections,one raw waveform point and opaque unsupported/short records. */
export declare function decodeViatomVtm20fData(frame: ViatomVtm20fFrame): ViatomVtm20fData;
