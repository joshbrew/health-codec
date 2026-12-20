import type { BhapticsDeviceInfo, BhapticsMapping, BhapticsJson, BhapticsTarget } from "./types.js";
export declare class BhapticsError extends Error {
    readonly code: "input" | "busy" | "closed" | "aborted" | "deadline" | "native" | "protocol" | "unsupported" | "unavailable";
    readonly native?: unknown;
    constructor(code: "input" | "busy" | "closed" | "aborted" | "deadline" | "native" | "protocol" | "unsupported" | "unavailable", native?: unknown);
}
export declare const fields: (v: unknown, keys: readonly string[]) => Record<string, unknown>;
export declare const integer: (v: unknown, min: number, max: number) => number;
export declare const number: (v: unknown, min: number, max: number) => number;
export declare const text: (v: unknown, max?: number) => string;
export declare const positions: readonly ["Vest", "ForearmL", "ForearmR", "Head", "HandL", "HandR", "FootL", "FootR", "GloveL", "GloveR"];
export declare function targets(v: unknown): Readonly<Record<string, BhapticsTarget>>;
export declare function array(v: unknown, min: number, max: number, limit?: number): number[];
/** Parse exact raw JSON rather than the public SDK wrapper's catch-and-empty-array fallback. */
export declare function readBhapticsDevices(raw: string): BhapticsJson<BhapticsDeviceInfo>;
export declare function readBhapticsMappings(raw: string): BhapticsJson<BhapticsMapping>;
