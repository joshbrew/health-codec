import type { ViatomOxyModel } from "../types.js";
import type { ViatomOxyA5Options, ViatomOxyA5Connection } from "./types.js";
export declare function snapshotOxyA5<M extends ViatomOxyModel>(input: ViatomOxyA5Options<M>): ViatomOxyA5Options<M>;
/** Start only the selected common-Oxy A5 plaintext edition;await ready,close in finally.
 * Setup performs E1 identity only. The caller selects the independently established radio/firmware edition;
 * no chooser,classic/FE60 fallback,automatic stream/auth/clock/config/measurement writes or hidden polling.
 * Native files retain F1/F2/F3/F4 envelopes but common Oxy finalized bodies need the selected classic Oxy reader. */
export declare function createViatomOxyA5<const M extends ViatomOxyModel>(input: ViatomOxyA5Options<M>): ViatomOxyA5Connection<M>;
