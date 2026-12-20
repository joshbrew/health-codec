import { type ViatomEcgMapping } from "./device-core.js";
import type { ViatomEcgFamily, ViatomEcgOptions, ViatomEcgConnection, ViatomEcgMetadata } from "./types.js";
export type { ViatomEcgMapping, ViatomEcgData, ViatomEcgRoutes, } from "./device-core.js";
/** Selected common getters and native .api.connection();one owned demand cursor,with raw frames and host receipt clocks. */
export declare function viatomEcgDevice<const M extends ViatomEcgMapping<F>, const F extends ViatomEcgFamily>(mapping: M & Record<Exclude<keyof M, keyof ViatomEcgMapping<F>>, never>, input: Omit<ViatomEcgOptions<F>, "signal"> & {
    readonly family: F;
}): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, ViatomEcgConnection<F>, import("./types.js").ViatomEcgProfileReading<F, ViatomEcgMetadata<F>> | import("./types.js").ViatomEcgReading<F> | (F extends "er1" ? import("./axis.js").ViatomEr1AxisReading : never), import("./device-core.js").ViatomEcgRoutes<M, F, ViatomEcgConnection<F>, ViatomEcgMetadata<F>>>;
