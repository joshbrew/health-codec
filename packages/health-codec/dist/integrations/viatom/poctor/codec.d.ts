import type { ViatomPoctorFrame, ViatomPoctorData } from "./types.js";
/** Strict CRLF record boundary. Fixes SDK whole-buffer/coalesced handling without inventing header/checksum/record counters. */
export declare function createViatomPoctorDecoder(maxRecordBytes?: number): {
    readonly bufferedBytes: number;
    reset(): void;
    finish(): {
        frames: number;
    };
    push(input: Uint8Array): readonly ViatomPoctorFrame[];
};
/** Full strict UTF8 CSV/source semantics with raw bytes,nullable canonical values and separately labeled SDK defaults/overflow. */
export declare function decodeViatomPoctorData(frame: ViatomPoctorFrame): ViatomPoctorData;
