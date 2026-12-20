import { viatomLiveDevice } from "../device.js";
import type { ViatomMapping } from "../types.js";
import { snapshotOxyModel, createViatomOxyModel } from "./native.js";
import type {
  ViatomOxyModel,
  ViatomOxyModelDeviceOptions,
  ViatomOxyModelConnection,
  ViatomOxyModelMetadata,
} from "./types.js";
/** Familiar selected getters/native tools with exact model/registry/profile hints,one canonical live projection and exclusive cursor.
 * ppg:true selects classic1B via waveform:true;ppg:'raw-optical' selects distinct demand1C IR/red/motion.
 * Neither selection enables automatic S3 streams or establishes acquisition continuity.
 */
export function viatomOxyModelDevice<
  const M extends ViatomMapping,
  const N extends ViatomOxyModel,
>(
  mapping: M & Record<Exclude<keyof M, keyof ViatomMapping>, never>,
  input: ViatomOxyModelDeviceOptions<N>,
) {
  const o = snapshotOxyModel(input);
  return viatomLiveDevice<
    M,
    "oxy",
    ViatomOxyModelConnection<N>,
    ViatomOxyModelMetadata<N>
  >(
    mapping,
    { ...o, family: "oxy", expectedSerial: o.expectedInfo.SN },
    (prepared, signal) =>
      createViatomOxyModel({
        ...o,
        source: prepared.source,
        expectedInfo: prepared.expectedInfo!,
        signal,
      }),
  );
}
