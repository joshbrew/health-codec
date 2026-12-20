export { viatomPc300Profiles } from "./profiles.js";
import type { ViatomPc300Options, ViatomPc300Model, ViatomPc300Connection } from "./types.js";
export declare function snapshotPc300<M extends ViatomPc300Model>(input: ViatomPc300Options<M>): ViatomPc300Options<M>;
/** Three read-only identity/INFO queries at startup. Native acquisition/settings controls are explicit;all passive feeds share one bounded cursor. */
export declare function createViatomPc300<const M extends ViatomPc300Model>(input: ViatomPc300Options<M>): ViatomPc300Connection<M>;
