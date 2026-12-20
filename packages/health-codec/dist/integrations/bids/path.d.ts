import type { BidsName } from "./types.js";
/** Strict portable dataset-relative paths; no decoding, normalization, traversal, URI or absolute path support. */
export declare function bidsPath(input: string): string;
/** Syntax/entity ordering parser, not a suffix/modality conformance validator. Unknown entity names are rejected. */
export declare function parseBidsName(input: string): BidsName;
