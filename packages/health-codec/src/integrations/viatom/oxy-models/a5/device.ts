import { viatomLiveDevice } from "../../device.js";
import type { ViatomMapping } from "../../types.js";
import type { ViatomOxyModel } from "../types.js";
import { snapshotOxyA5, createViatomOxyA5 } from "./native.js";
import type {
  ViatomOxyA5Options,
  ViatomOxyA5Connection,
  ViatomOxyA5Metadata,
} from "./types.js";
/** Familiar selected getOxygenSaturation/getHeartRate/getPpg/getActivity/getEvents/getProfile and canonical .api.connection().
 * ppg:'raw-optical' issues05/0701;display PPG shares combined04 with other metrics,not raw IR/red channels. */
export function viatomOxyA5Device<
  const M extends ViatomMapping,
  const N extends ViatomOxyModel,
>(
  mapping: M & Record<Exclude<keyof M, keyof ViatomMapping>, never>,
  input: Omit<ViatomOxyA5Options<N>, "signal">,
) {
  const o = snapshotOxyA5(input);
  return viatomLiveDevice<
    M,
    "oxy2",
    ViatomOxyA5Connection<N>,
    ViatomOxyA5Metadata<N>
  >(mapping, { ...o, family: "oxy2" }, (prepared, signal) =>
    createViatomOxyA5({
      ...o,
      source: prepared.source,
      expectedInfoPayload: prepared.expectedInfoPayload!,
      signal,
    }),
  );
}
