import {
  createAd5Device,
  type ViatomAd5Mapping,
  type ViatomAd5DeviceDefinition,
} from "./device-core.js";
import { ad5SessionProfile } from "./native.js";
import type { ViatomAd5DeviceOptions } from "./types.js";
export type { ViatomAd5Mapping, ViatomAd5HeartRate } from "./device-core.js";
/** Familiar SDK50 HR/events/profile with its literal native metadata and one shared cursor. */
export function viatomAd5Device<const M extends ViatomAd5Mapping>(
  mapping: M & Record<Exclude<keyof M, keyof ViatomAd5Mapping>, never>,
  input: ViatomAd5DeviceOptions,
): ViatomAd5DeviceDefinition<M, typeof ad5SessionProfile> {
  return createAd5Device(mapping, input, ad5SessionProfile);
}
