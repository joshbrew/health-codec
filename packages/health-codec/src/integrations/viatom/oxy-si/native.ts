import { ViatomError } from "../types.js";
import { createViatomAutomatic } from "../oxy-auto/native.js";
import type { ViatomAutomaticPolicy } from "../oxy-auto/types.js";
import { createViatomSiDecoder, encodeViatomSiRequest } from "./codec.js";
import {
  viatomSiProfiles,
  type ViatomSiOptions,
  type ViatomSiModel,
  type ViatomSiConnection,
} from "./types.js";
import { openViatomSiGatt, viatomSiGatt } from "./gatt.js";
/** Own literal model policy with explicit dual-channel hooks;shared automatic lifecycle/projections stay canonical. */
export function viatomSiPolicy<const M extends ViatomSiModel>(
  model: M,
): ViatomAutomaticPolicy<
  "oxy-si-sdk139-plaintext",
  M,
  (typeof viatomSiProfiles)[M],
  "oxy-si"
> {
  if (!Object.hasOwn(viatomSiProfiles, model)) throw new ViatomError("input");
  return Object.freeze<
    ViatomAutomaticPolicy<
      "oxy-si-sdk139-plaintext",
      M,
      (typeof viatomSiProfiles)[M],
      "oxy-si"
    >
  >({
    profile: "oxy-si-sdk139-plaintext",
    model,
    sdkModelId: viatomSiProfiles[model],
    family: "oxy-si",
    gatt: viatomSiGatt.automatic,
    infoCommand: 29,
    infoSequence: 0,
    openLink: (input, signal, fail) =>
      input.openLink
        ? input.openLink(signal, fail)
        : openViatomSiGatt(input.device, input.expectedDeviceId, signal, fail),
    createDecoder: (max) => {
      const decoder = createViatomSiDecoder(max);
      return {
        get bufferedBytes() {
          return decoder.bufferedBytes;
        },
        push: (bytes, channel) =>
          decoder.push(bytes, channel as "classic" | "automatic"),
      };
    },
    encode: (command, sequence, body) =>
      encodeViatomSiRequest(command as 29 | 16, sequence, body),
    matches: (frame, sequence, counter) =>
      frame.transportChannel === "classic"
        ? frame.sequence === 0
        : counter === "preserve" || frame.sequence === sequence,
    validate: (frame) => {
      const classic = frame.command === 29;
      if (frame.transportChannel !== (classic ? "classic" : "automatic"))
        throw new ViatomError("ownership");
      if (frame.status !== (classic ? 0 : 1))
        throw new ViatomError(
          frame.status === 242 ? "access-required" : "device",
          frame.status,
        );
    },
  });
}
/** Selected Si dual-service classic1D INFO38 plus A5 automatic controls/feeds. No encryption/clock/file workflow is inferred. */
export function createViatomSi<const M extends ViatomSiModel>(
  input: ViatomSiOptions<M>,
): ViatomSiConnection<M> {
  if (!input) throw new ViatomError("input");
  return createViatomAutomatic(input, viatomSiPolicy(input.model));
}
