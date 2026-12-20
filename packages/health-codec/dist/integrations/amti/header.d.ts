import type { AmtiBsfHeader, AmtiBsfMainHeader } from "./types.js";
export declare function amtiMain(raw: Uint8Array): AmtiBsfMainHeader;
/** Exact observed105 layout only. Native channel maps and unit flags are metadata,not a coordinate/unit transform. */
export declare function amtiHeader(raw: Uint8Array, maxRows: number): AmtiBsfHeader;
/** Validate a custom connector against the canonical raw-backed native header
 * once at setup. Unknown extra fields are not assigned native meaning. */
export declare function validateAmtiBsfHeader(h: AmtiBsfHeader): AmtiBsfHeader;
