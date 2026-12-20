import { viatomLiveDevice } from "../device.js";
import type { ViatomMapping } from "../types.js";
import { snapshotOxy2Model, createViatomOxy2Model } from "./native.js";
import type {
  ViatomOxy2Model,
  ViatomOxy2ModelDeviceOptions,
  ViatomOxy2ModelConnection,
  ViatomOxy2ModelMetadata,
} from "./types.js";
/** Inert selected common getters;start({}) validates stable native INFO. Raw optical05 and combined display04 stay distinct. Native tools remain on .api.connection(). */
export function viatomOxy2ModelDevice<
  const M extends ViatomMapping,
  const N extends ViatomOxy2Model,
>(
  mapping: M & Record<Exclude<keyof M, keyof ViatomMapping>, never>,
  input: ViatomOxy2ModelDeviceOptions<N>,
) {
  const o = snapshotOxy2Model(input);
  return viatomLiveDevice<
    M,
    "oxy2",
    ViatomOxy2ModelConnection<N>,
    ViatomOxy2ModelMetadata<N>
  >(mapping, { ...o, family: "oxy2" }, (prepared, signal) =>
    createViatomOxy2Model({
      ...o,
      source: prepared.source,
      expectedInfoPayload: prepared.expectedInfoPayload!,
      signal,
    }),
  );
}
