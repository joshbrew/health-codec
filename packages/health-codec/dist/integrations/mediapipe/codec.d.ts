import { type MediaPipeTask, type MediaPipeOptions, type MediaPipeResults, type MediaPipeReading, type MediaPipeProfile } from "./types.js";
export declare function mpView(v: unknown, type: typeof Float32Array): Float32Array<ArrayBuffer>;
export declare function mpView(v: unknown, type: typeof Uint8ClampedArray): Uint8ClampedArray<ArrayBuffer>;
export declare function mpObject(v: unknown, allowed?: readonly string[]): Record<string, unknown>;
export declare function mpArray(v: unknown, max: number): unknown[];
export declare function mpInt(v: unknown, min: number, max: number): number;
export declare function mpNumber(v: unknown): number;
export declare function mpText(v: unknown, max?: number): string;
export declare function mediaPipeConfig<T extends MediaPipeTask>(input: MediaPipeOptions<T>): MediaPipeProfile<T>;
export declare function mpSource(input: MediaPipeOptions["source"]): MediaPipeOptions["source"];
/** Copies native scalars/arrays and callback-owned masks once. Client validation reuses owned masks and never rescales/reorders values. */
export declare function snapshotMediaPipeResult<T extends MediaPipeTask>(profile: MediaPipeProfile<T>, input: unknown, native?: boolean): MediaPipeResults[T];
export declare function validateMediaPipeReading<T extends MediaPipeTask>(profile: MediaPipeProfile<T>, source: MediaPipeOptions["source"], value: unknown): MediaPipeReading<T>;
