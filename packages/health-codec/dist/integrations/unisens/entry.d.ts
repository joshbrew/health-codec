import { type BinaryFileSource } from "../../files/binary.js";
import type { UnisensOptions, UnisensEntry, UnisensBlock } from "./types.js";
export declare function unisensLimits(o: UnisensOptions): {
    bytes: number;
    rows: number;
    file: number;
    text: number;
};
/** Selected entries keep separate row indices and time bases. No modality/clock inference from filenames. */
export declare function readUnisensEntry(source: BinaryFileSource, entry: UnisensEntry, o: UnisensOptions, range?: {
    fromRow?: number;
    toRow?: number;
}): AsyncGenerator<UnisensBlock>;
