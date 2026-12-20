import {
  viatomAutomaticDevice,
  type ViatomAutomaticMapping,
} from "../oxy-auto/device.js";
import { viatomS2Policy } from "./native.js";
import type { ViatomS2Options } from "./types.js";
export interface ViatomS2Mapping extends ViatomAutomaticMapping {}
/** Exact model65/family/profile hints and familiar getters;feed enable remains explicit. */
export function viatomS2Device<const M extends ViatomS2Mapping>(
  mapping: M & Record<Exclude<keyof M, keyof ViatomS2Mapping>, never>,
  input: Omit<ViatomS2Options, "signal">,
) {
  return viatomAutomaticDevice(mapping, input, viatomS2Policy);
}
