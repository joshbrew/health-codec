import type { ViatomLpm311Frame, ViatomLpm311Data } from "./types.js";
/** Exact finite source getData write;no fake protocol command,CRC,ACK or transaction ID. */
export declare const encodeViatomLpm311DataRequest: () => Uint8Array<ArrayBuffer>;
/** Explicit aligned44-byte size-only policy on the canonical fixed framer. */
export declare function createViatomLpm311Decoder(): {
    readonly bufferedBytes: number;
    reset(): void;
    finish(): {
        frames: number;
    };
    push(input: Uint8Array): readonly ViatomLpm311Frame[];
};
/** Complete fields + explicit SDK-derived/fallback view. Invalid fields stay nullable in reported data. */
export declare function decodeViatomLpm311Data(frame: ViatomLpm311Frame): ViatomLpm311Data;
