import { type TekscanMovieOptions } from "./types.js";
/** Internal data-only snapshot. Bounds precede source opening or worker creation. */
export declare function tekscanObject(input: unknown, keys: readonly string[]): Record<string, unknown>;
/** Validate and snapshot all parser configuration without opening a file. Source
 * and expected pins are immutable; an optional AbortSignal stays caller-owned. */
export declare function validateTekscanMovieOptions(input: TekscanMovieOptions): Readonly<TekscanMovieOptions>;
