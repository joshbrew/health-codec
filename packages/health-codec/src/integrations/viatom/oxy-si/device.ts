import {
  viatomAutomaticDevice,
  type ViatomAutomaticMapping,
} from "../oxy-auto/device.js";
import { ViatomError } from "../types.js";
import { viatomSiPolicy } from "./native.js";
import type { ViatomSiOptions, ViatomSiModel } from "./types.js";
export interface ViatomSiMapping extends ViatomAutomaticMapping {}
/** Exact selected Si model/SDK-ID and transport provenance hints with the familiar automatic getters/native .api. */
export function viatomSiDevice<
  const M extends ViatomSiMapping,
  const N extends ViatomSiModel,
>(
  mapping: M & Record<Exclude<keyof M, keyof ViatomSiMapping>, never>,
  input: Omit<ViatomSiOptions<N>, "signal">,
) {
  if (!input) throw new ViatomError("input");
  return viatomAutomaticDevice(mapping, input, viatomSiPolicy(input.model));
}
