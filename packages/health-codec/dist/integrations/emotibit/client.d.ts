import type { EmotiBitOptions, EmotiBitConnection } from "./types.js";
/** Demand-driven owned native datagrams;no clock interpolation or implicit metadata discovery. */
export declare function connectEmotiBit(input: EmotiBitOptions): Promise<EmotiBitConnection>;
