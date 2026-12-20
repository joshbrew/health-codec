import type { ShimmerSdk, ShimmerOptions, ShimmerConnection, ShimmerBatch } from "./types.js";
import { ShimmerError } from "./snapshot.js";
/** Owns one fresh Shimmer3/3R SDK client. No SDK import, timer, discovery or native process at module load.
 * Batches copy each emitted frame once because the SDK/transport may reuse its buffers. Class methods stay on sdk.
 * The callback source cannot pause the device: rejected output/overflow closes the connection visibly.
 */
export declare function connectShimmer<C extends ShimmerSdk>(options: ShimmerOptions<C> & {
    readonly signal?: AbortSignal;
    readonly onBatch: (batch: ShimmerBatch) => void | Promise<void>;
    readonly onError?: (error: ShimmerError) => void;
}): Promise<ShimmerConnection<C>>;
