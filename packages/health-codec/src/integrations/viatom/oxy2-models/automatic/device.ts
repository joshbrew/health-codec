import { viatomAutomaticDevice } from "../../oxy-auto/device.js";
import { oxy2AutomaticPolicy } from "./native.js";
import type { ViatomOxy2Model } from "../types.js";
import type {
  ViatomOxy2AutomaticOptions,
  ViatomOxy2AutomaticMapping,
} from "./types.js";
/**
 * Inert familiar getters over one bounded push FIFO;start({}) opens/checks INFO and writes only explicitly supplied streams.
 * ppg:'raw-optical' selects paired IR/red feed19;ppg:true selects display feed18. Sleep/HR come from parameters17,XYZ from20.
 * Getter selection does not enable feeds. Native .api.connection().read() exposes each complete correlated packet without common cursor skipping.
 */
export function viatomOxy2AutomaticDevice<
  const M extends ViatomOxy2AutomaticMapping,
  const N extends ViatomOxy2Model,
>(
  mapping: M &
    Record<Exclude<keyof M, keyof ViatomOxy2AutomaticMapping>, never>,
  input: Omit<ViatomOxy2AutomaticOptions<N>, "signal">,
) {
  return viatomAutomaticDevice(mapping, input, oxy2AutomaticPolicy(input));
}
