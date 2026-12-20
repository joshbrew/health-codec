import { ViatomError } from "../../types.js";
import { createViatomAutomatic } from "../../oxy-auto/native.js";
import type { ViatomAutomaticPolicy } from "../../oxy-auto/types.js";
import { viatomOxy2ModelProfiles } from "../profiles.js";
import type { ViatomOxy2Model } from "../types.js";
import type {
  ViatomOxy2AutomaticOptions,
  ViatomOxy2AutomaticConnection,
} from "./types.js";
/** Internal independently audited protocol policy;one shared model table and automatic engine. */
export function oxy2AutomaticPolicy<M extends ViatomOxy2Model>(
  input: ViatomOxy2AutomaticOptions<M>,
): ViatomAutomaticPolicy<
  "oxy2-automatic-sdk139-plaintext",
  M,
  (typeof viatomOxy2ModelProfiles)[M]["sdkModelId"],
  "oxy2"
> {
  if (
    !input ||
    input.profile !== "oxy2-automatic-sdk139-plaintext" ||
    !Object.hasOwn(viatomOxy2ModelProfiles, input.model) ||
    [
      "family",
      "fileAccess",
      "hid",
      "waveform",
      "expectedSerial",
      "expectedInfo",
      "createCipher",
    ].some((k) => Object.hasOwn(input, k))
  )
    throw new ViatomError("input");
  const model = viatomOxy2ModelProfiles[input.model];
  return Object.freeze({
    profile: "oxy2-automatic-sdk139-plaintext",
    model: input.model,
    sdkModelId: model.sdkModelId,
    family: "oxy2",
    gatt: model.gatt,
  });
}
/**
 * Open a selected plaintext automatic OxyII session. Await ready,then read() pulls one queued packet or null.
 * INFO E1 validates independent stable native pins first;optional streams sends the complete10 mask afterwards.
 * setStreaming() preserves all four explicit booleans;no inferred polling,auth,clock,file or backend work.
 * Always close in finally. Closing releases the owned link/queue and does not attest physical acquisition stopped.
 */
export function createViatomOxy2Automatic<const M extends ViatomOxy2Model>(
  input: ViatomOxy2AutomaticOptions<M>,
): ViatomOxy2AutomaticConnection<M> {
  return createViatomAutomatic(input, oxy2AutomaticPolicy(input));
}
