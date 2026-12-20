import { viatomLiveDevice } from "../device.js";
import type { ViatomMapping } from "../types.js";
import type { ViatomOxyModel } from "../oxy-models/types.js";
import { snapshotViatomFe60, createViatomFe60 } from "./native.js";
import type {
  ViatomFe60DeviceOptions,
  ViatomFe60Connection,
  ViatomFe60Metadata,
} from "./types.js";
/**
 * Inert common definition: `start({})` opens the selected classic FE60 session and validates INFO before data access.
 * Choose `ppg:'raw-optical'` for full IR/red words or `ppg:true` with waveform:true for display bytes.
 * Selected getters retain concrete types; `.api.connection()` exposes all canonical classic native tools and exact model/radio metadata.
 * Each getter acquires a separate observation through one exclusive demand cursor; raw preserves source bytes and receipt clocks.
 */
export function viatomFe60Device<
  const M extends ViatomMapping,
  const N extends ViatomOxyModel,
>(
  mapping: M & Record<Exclude<keyof M, keyof ViatomMapping>, never>,
  input: ViatomFe60DeviceOptions<N>,
) {
  const o = snapshotViatomFe60(input);
  return viatomLiveDevice<
    M,
    "oxy",
    ViatomFe60Connection<N>,
    ViatomFe60Metadata<N>
  >(
    mapping,
    { ...o, family: "oxy", expectedSerial: o.expectedInfo.SN },
    (prepared, signal) =>
      createViatomFe60({
        ...o,
        source: prepared.source,
        expectedInfo: prepared.expectedInfo!,
        signal,
      }),
  );
}
