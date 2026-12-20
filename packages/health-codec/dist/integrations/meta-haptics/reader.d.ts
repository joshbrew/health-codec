import type { MetaHapticClip, MetaHapticFile, MetaHapticsAcf, MetaHapticsAcfFile } from "./types.js";
export declare class MetaHapticsError extends Error {
    readonly code: "format" | "capacity" | "unsupported" | "input" | "closed";
    constructor(code: "format" | "capacity" | "unsupported" | "input" | "closed");
}
export declare const fields: (v: unknown, keys: readonly string[]) => Record<string, unknown>;
export declare function scalar(v: unknown, min: number, max: number): number;
/** Read .haptic 1.0.0 from strict JSON or an own-data tree. Bounded to 1 hour/131072 points.
 * Duplicate envelope times are retained; unknown metadata survives; unknown signal semantics reject.
 * Frequency may be empty/absent per the prose specification. No SDK, file/network I/O or output occurs. */
export declare function readMetaHaptic(v: string | MetaHapticFile): MetaHapticClip;
/** Read native ACF settings from strict JSON or an own-data tree. Upstream ACF examples are JSON5;
 * parse them explicitly with your chosen JSON5 reader before passing the tree. Never evaluates code.
 * C source semantics take precedence over contradictory prose: ducking is gain and fade is percent. */
export declare function readMetaHapticsAcf(v: string | MetaHapticsAcfFile): MetaHapticsAcf;
export declare function assertAsset(clip: unknown, acf: unknown): void;
