import { ViatomError, type ViatomFamily } from "../types.js";
import {
  prepareViatomFileAcquisition,
  type ViatomFileAcquisitionInput,
} from "../file-acquisition.js";
import {
  oxyClassicRecordingDevice,
  oxyClassicRecordingPolicy,
  type ViatomOxyClassicRecordPolicy,
  type ViatomOxyClassicMapping,
} from "../oxy-classic-device.js";
import { viatomSiProfiles, type ViatomSiModel } from "./types.js";
import {
  createViatomSiFile,
  snapshotSiFile,
  type ViatomSiFileSetup,
  type ViatomSiFileMetadata,
} from "./file-client.js";
export type ViatomSiRecordingDeviceOptions<
  M extends ViatomSiModel = ViatomSiModel,
> = ViatomOxyClassicRecordPolicy<"oxy-si-classic40-stored-sdk139"> &
  ViatomFileAcquisitionInput<ViatomSiFileSetup<NoInfer<M>>, ViatomFamily> & {
    readonly model: M;
  };
/** Si file-only classic Oxy40 finite getters. Explicit selected model plus JSON INFO14 file identity;no box-INFO/A5 fallback. */
export function viatomSiRecordingDevice<
  const M extends ViatomOxyClassicMapping,
  const N extends ViatomSiModel,
>(
  mapping: M & Record<Exclude<keyof M, keyof ViatomOxyClassicMapping>, never>,
  input: ViatomSiRecordingDeviceOptions<N>,
) {
  if (
    !input ||
    !Object.hasOwn(viatomSiProfiles, input.model) ||
    (input.native && input.native.model !== input.model)
  )
    throw new ViatomError("input");
  const p = oxyClassicRecordingPolicy(input, "oxy-si-classic40-stored-sdk139"),
    a = prepareViatomFileAcquisition<
      ViatomSiFileSetup<N>,
      ViatomFamily,
      ViatomSiFileMetadata<N>
    >(
      input,
      p.maxBytes,
      (native, source) => snapshotSiFile({ ...native, source }),
      (native, source, signal) =>
        createViatomSiFile({ ...native, source, signal }),
    );
  return oxyClassicRecordingDevice(
    mapping,
    p,
    {
      profile: "oxy-si-classic40-stored-sdk139",
      model: input.model,
      sdkModelId: viatomSiProfiles[input.model],
    } as const,
    a,
  );
}
