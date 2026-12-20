import type { AhapDocument, AhapInspection, AhapLimits } from "./types.js";
export declare class AhapError extends Error {
    readonly code: "input" | "format" | "capacity";
    constructor(code: "input" | "format" | "capacity");
}
/** Bounded synchronous inspection of native AHAP JSON; no audio I/O, SDK, worker or output starts. */
export declare function readAhap(input: string | Uint8Array, options?: AhapLimits): AhapInspection;
/** Serialize an own-data native AHAP tree. No toJSON/getters, dropped undefined, default filling or clamping.
 * Whitespace/number spellings from a read are retained separately in inspection.rawText.
 * Shape-valid files can still be rejected, clamped or defaulted by a native Apple engine.
 */
export declare function writeAhap(document: AhapDocument, options?: AhapLimits): string;
