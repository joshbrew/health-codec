import type { KistlerDatHeader } from "./types.js";
/** Exact observed single-device layout only. All uncertain fields stay native.
 * read must supply exact bounded owned ranges; the caller owns its deadline. */
export declare function readKistlerHeader(read: (at: number, n: number) => Promise<Uint8Array>, maxRows: number): Promise<KistlerDatHeader>;
