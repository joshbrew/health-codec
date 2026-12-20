import { type RdaOptions, type RdaConnection, type RdaFormat } from "./types.js";
/** Passive, exclusive RDA link. Run in an existing acquisition worker/HTTP host to keep framing off the UI.
 * Bounds apply to whole operations; repeated tiny host reads cannot renew a deadline or starve timers. */
export declare function connectRda<const F extends RdaFormat = "float32">(input: RdaOptions<F>): Promise<RdaConnection<F>>;
