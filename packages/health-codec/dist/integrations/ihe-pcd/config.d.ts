import type { PcdParseOptions } from "./types.js";
/** Snapshot and validate parser budgets before opening a feed. No I/O or backend. */
export declare function pcdParseOptions(options?: PcdParseOptions): Readonly<PcdParseOptions>;
