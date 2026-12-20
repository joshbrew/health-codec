import {
  viatomAutomaticDevice,
  type ViatomAutomaticMapping,
  type ViatomAutomaticSignal,
} from "../oxy-auto/device.js";
import { viatomS3Policy } from "./native.js";
import type { ViatomS3Options } from "./types.js";
export interface ViatomS3Mapping extends ViatomAutomaticMapping {}
export interface ViatomS3Signal<K> extends ViatomAutomaticSignal<K> {}
/** Selected S3 getters and literal metadata over the canonical automatic FIFO/projection. */
export function viatomS3Device<const M extends ViatomS3Mapping>(
  mapping: M & Record<Exclude<keyof M, keyof ViatomS3Mapping>, never>,
  input: Omit<ViatomS3Options, "signal">,
) {
  return viatomAutomaticDevice(mapping, input, viatomS3Policy);
}
