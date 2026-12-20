import type { ViatomOxyModel, ViatomOxyModelOptions, ViatomOxyModelConnection } from "./types.js";
export declare function snapshotOxyModel<M extends ViatomOxyModel>(input: ViatomOxyModelOptions<M>): ViatomOxyModelOptions<M>;
/** One selected classic Oxy client. Stable SN/software/hardware pins precede any data/file access and are rechecked on INFO/list refresh.
 * Calls the canonical native engine;no second transfer/ownership implementation or backend is introduced.
 */
export declare function createViatomOxyModel<const M extends ViatomOxyModel>(input: ViatomOxyModelOptions<M>): ViatomOxyModelConnection<M>;
