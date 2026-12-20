import { ViatomError } from "../types.js";
import { snapshotViatomClassicBinding } from "../classic-binding.js";
import { createViatom } from "../client.js";
import { viatomOxyModelProfiles } from "./profiles.js";
import type {
  ViatomOxyModel,
  ViatomOxyModelOptions,
  ViatomOxyModelConnection,
} from "./types.js";
export function snapshotOxyModel<M extends ViatomOxyModel>(
  input: ViatomOxyModelOptions<M>,
): ViatomOxyModelOptions<M> {
  if (
    !input ||
    input.profile !== "oxy-classic-models-sdk139" ||
    !Object.hasOwn(viatomOxyModelProfiles, input.model)
  )
    throw new ViatomError("input");
  return { ...input, ...snapshotViatomClassicBinding(input) };
}
/** One selected classic Oxy client. Stable SN/software/hardware pins precede any data/file access and are rechecked on INFO/list refresh.
 * Calls the canonical native engine;no second transfer/ownership implementation or backend is introduced.
 */
export function createViatomOxyModel<const M extends ViatomOxyModel>(
  input: ViatomOxyModelOptions<M>,
): ViatomOxyModelConnection<M> {
  const o = snapshotOxyModel(input),
    c = createViatom({
      ...o,
      family: "oxy",
      expectedSerial: o.expectedInfo.SN,
    });
  return Object.freeze({
    ...c,
    get closed() {
      return c.closed;
    },
    metadata() {
      return {
        ...c.metadata(),
        profile: o.profile,
        model: o.model,
        sdkModelId: viatomOxyModelProfiles[o.model].sdkModelId,
        expectedInfo: { ...o.expectedInfo },
        identity: "selected-link-and-stable-native-info" as const,
      };
    },
  });
}
