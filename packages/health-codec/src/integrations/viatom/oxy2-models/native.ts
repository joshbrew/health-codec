import { ViatomError } from "../types.js";
import { createViatom } from "../client.js";
import { snapshotViatomA5Binding } from "../a5-binding.js";
import { viatomOxy2ModelProfiles } from "./profiles.js";
import type {
  ViatomOxy2Model,
  ViatomOxy2ModelOptions,
  ViatomOxy2ModelConnection,
} from "./types.js";
export function snapshotOxy2Model<M extends ViatomOxy2Model>(
  input: ViatomOxy2ModelOptions<M>,
): ViatomOxy2ModelOptions<M> {
  if (
    !input ||
    input.profile !== "oxy2-models-sdk139" ||
    !Object.hasOwn(viatomOxy2ModelProfiles, input.model)
  )
    throw new ViatomError("input");
  return { ...input, ...snapshotViatomA5Binding(input) };
}
/**
 * Open the explicit OxyII model session;await ready and close in finally. Startup sends E1 INFO and only explicitly selected preparation commands.
 * `.getRawPpg()` sends05/0701;`.read()` sends04;native config/battery/files retain their canonical contracts.
 * No automatic feed enable,clock/settings/measurement writes or transport/backend fallback.
 */
export function createViatomOxy2Model<const M extends ViatomOxy2Model>(
  input: ViatomOxy2ModelOptions<M>,
): ViatomOxy2ModelConnection<M> {
  const o = snapshotOxy2Model(input),
    c = createViatom({ ...o, family: "oxy2" });
  return Object.freeze<ViatomOxy2ModelConnection<M>>({
    ...c,
    get closed() {
      return c.closed;
    },
    metadata() {
      return {
        ...c.metadata(),
        profile: o.profile,
        model: o.model,
        sdkModelId: viatomOxy2ModelProfiles[o.model].sdkModelId,
        radio: "e8fb",
        identity: "selected-link-and-stable-binary-info",
      };
    },
  });
}
