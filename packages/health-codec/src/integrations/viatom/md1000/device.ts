import {
  createAd5Device,
  type ViatomAd5Mapping,
  type ViatomAd5DeviceDefinition,
} from "../ad5/device-core.js";
import { md1000SessionProfile } from "./native.js";
import type { ViatomMd1000DeviceOptions } from "./types.js";
/** Selected familiar HR/events/profile getters,complete raw Ad5Data and literal MD1000 model/ID hints through canonical .api.connection(). */
export function viatomMd1000Device<const M extends ViatomAd5Mapping>(
  mapping: M & Record<Exclude<keyof M, keyof ViatomAd5Mapping>, never>,
  input: ViatomMd1000DeviceOptions,
): ViatomAd5DeviceDefinition<M, typeof md1000SessionProfile> {
  return createAd5Device(mapping, input, md1000SessionProfile);
}
