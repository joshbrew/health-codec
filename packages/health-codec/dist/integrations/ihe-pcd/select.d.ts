import type { PcdSelections, PcdSelected, PcdReport } from "./types.js";
/** Explicit code/system/type mappings;results retain patient/order/path/source indices and every native status unless a status filter is supplied. */
export declare function selectPcdMetrics<const S extends PcdSelections>(report: PcdReport, selections: S): PcdSelected<S>;
