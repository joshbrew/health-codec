/** Shimmer3/3R structural SDK interoperability; no vendor runtime is imported or bundled. */
export { connectShimmer } from "../integrations/shimmer/client.js";
export {
  shimmerDevice,
  createShimmerProjection,
} from "../integrations/shimmer/device.js";
export { ShimmerError } from "../integrations/shimmer/snapshot.js";
export type * from "../integrations/shimmer/types.js";
