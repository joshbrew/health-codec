import {
  viatomEcgLiveDevice,
  type ViatomEcgMapping,
} from "../ecg/device-core.js";
import type { ViatomEcgOptions } from "../ecg/types.js";
import { viatomEcgModelProfiles } from "./profiles.js";
import { snapshotEcgModel, createViatomEcgModel } from "./native.js";
import type {
  ViatomEcgModel,
  ViatomEcgModelFamily,
  ViatomEcgModelDeviceOptions,
  ViatomEcgModelOptions,
  ViatomEcgModelMetadata,
  ViatomEcgModelConnection,
} from "./types.js";
/** Familiar selected getters with concrete model/profile/native hints. One shared ECG projection and exclusive demand cursor;getProfile never polls. */
export function viatomEcgModelDevice<
  const M extends ViatomEcgMapping<ViatomEcgModelFamily<N>>,
  const N extends ViatomEcgModel,
>(
  mapping: M &
    Record<
      Exclude<keyof M, keyof ViatomEcgMapping<ViatomEcgModelFamily<N>>>,
      never
    >,
  input: ViatomEcgModelDeviceOptions<N> & { readonly model: N },
) {
  const o = snapshotEcgModel<N>(input as unknown as ViatomEcgModelOptions<N>),
    family = viatomEcgModelProfiles[o.model].family as ViatomEcgModelFamily<N>;
  return viatomEcgLiveDevice<
    M,
    ViatomEcgModelFamily<N>,
    ViatomEcgModelConnection<N>,
    ViatomEcgModelMetadata<N>
  >(
    mapping,
    { ...o, family } as unknown as Omit<
      ViatomEcgOptions<ViatomEcgModelFamily<N>>,
      "signal"
    > & { family: ViatomEcgModelFamily<N> },
    (prepared, signal) =>
      createViatomEcgModel<N>({
        ...o,
        source: prepared.source,
        signal,
      } as ViatomEcgModelOptions<N> & { model: N }),
  );
}
