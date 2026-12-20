import type { ClariusCastEvent, ClariusCastLimits } from "./cast-types.js";
export declare function castLimits(o?: ClariusCastLimits): Readonly<{
    maxFrameBytes: number;
    maxPositions: number;
    maxTextBytes: number;
}>;
/** Snapshot exactly one pinned Cast13.1 callback event. Copies borrowed image bytes once; native structs/arrays
 * become independent frozen records. No sample decoding, compression, scaling, filtering or pixel reordering.
 * Rejects unknown struct fields/versions instead of guessing an ABI. Non-finite native doubles are preserved. */
export declare function captureClariusCastEvent(event: ClariusCastEvent, limits?: ClariusCastLimits): ClariusCastEvent;
/** Conservative bounded metadata estimate plus full retained image backing store. */
export declare function clariusCastEventBytes(e: ClariusCastEvent): number;
