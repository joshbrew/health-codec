import { type ViatomOxy2Info } from "./types.js";
/** Internal fixed38-byte INFO extraction. Input is an owned snapshot supplied by the facade.
 * ASCII is strict for existing Oxy/BP profiles;PF uses SDK UTF-8 with an18-byte declared cap.
 * Truncated selected serial fields reject instead of emulating SDK array truncation.
 */
export declare function readViatomInfo38(raw: Uint8Array, serialPolicy?: "ascii" | "sdk-utf8"): Omit<ViatomOxy2Info, "family">;
