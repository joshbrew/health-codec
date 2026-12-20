import type { ViatomCheckmePodLogOptions, ViatomCheckmePodLog } from "./types.js";
/** Exact oxi_T list;preserves duplicate records/reserved fields and invalid civil dates without a guessed UTC epoch/checksum. */
export declare function openViatomCheckmePodLog(input: Uint8Array, options: ViatomCheckmePodLogOptions): ViatomCheckmePodLog;
