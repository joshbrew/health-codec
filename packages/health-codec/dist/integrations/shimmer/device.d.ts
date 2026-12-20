import type { CallbackDeviceDefinition, LocalRoute } from "../../api/callback.js";
import type { ShimmerMapping, ShimmerSdk, ShimmerOptions, ShimmerBatch, ShimmerMetricBatch, ShimmerConnection } from "./types.js";
/** Captures the mapping once; native field order is indexed once per SDK layout, not per metric/sample. */
export declare function createShimmerProjection<const M extends ShimmerMapping>(mapping: M): (batch: ShimmerBatch) => {
    readonly [K in keyof M]: ShimmerMetricBatch;
};
type Routes<M extends ShimmerMapping, C extends ShimmerSdk> = {
    readonly [K in keyof M]: LocalRoute<ShimmerConnection<C>, ShimmerBatch> & {
        readonly select: (batch: ShimmerBatch) => ShimmerMetricBatch;
    };
};
/** Minimal common workflow for a host-supplied Shimmer SDK/transport. Metric fields are explicit, model-specific native methods remain on .api.connection().sdk.
 * One reader owns the physical stream. To consume simultaneous ECG/PPG/motion, project multiple groups from the same .raw batch with createShimmerProjection().
 * A single getter returns one fixed-size batch then STOPs; a stream holds acquisition until iteration ends.
 */
export declare function shimmerDevice<C extends ShimmerSdk, const M extends ShimmerMapping>(options: ShimmerOptions<C> & {
    readonly maxBufferedReadings?: number;
    readonly maxBufferedBytes?: number;
}, mapping: M): CallbackDeviceDefinition<void, ShimmerConnection<C>, ShimmerBatch, Routes<M, C>>;
export {};
