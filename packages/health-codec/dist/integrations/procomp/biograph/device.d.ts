import { type PullRoute } from "../../../api/pull.js";
import type { BioGraphConnection, BioGraphDeviceOptions, BioGraphReading, BioGraphMetric, BioGraphData } from "./types.js";
/** Canonical finite-file ownership: deadline/abort,one read at a time,late-open cleanup and acknowledged close. */
export declare function connectBioGraph<Input, M extends BioGraphMetric>(input: Input, options: BioGraphDeviceOptions<Input, M>, signal: AbortSignal): BioGraphConnection;
export type BioGraphRoutes<M extends BioGraphMetric> = {
    readonly [K in M]: PullRoute<BioGraphConnection, BioGraphReading> & {
        select(r: BioGraphReading): BioGraphData<K>;
    };
};
/** One explicitly selected typed common getter and the original header/cells alongside it.
 * A finite cursor is shared by getters/streams;exact block multiples finish with an empty done reading.
 * .api.connection() exposes bounded original-byte reads and metadata,not hardware control.
 */
export declare function bioGraphDevice<Input, const M extends BioGraphMetric>(options: BioGraphDeviceOptions<Input, M>): import("../../../api/pull.js").PullDeviceDefinition<Input, BioGraphConnection, BioGraphReading, BioGraphRoutes<M>>;
