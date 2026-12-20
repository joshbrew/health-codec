import { viatomAutomaticDevice } from "../../oxy-auto/device.js";
import type { ViatomOxy2AutomaticMapping } from "../automatic/types.js";
import type { ViatomOxy2Model } from "../types.js";
import {
  createViatomOxy2EncryptedAutomatic,
  snapshotOxy2Encrypted,
  oxy2EncryptedPolicy,
} from "./native.js";
import type {
  ViatomOxy2EncryptedAutomaticOptions,
  ViatomOxy2EncryptedAutomaticConnection,
} from "./types.js";
/** Inert familiar automatic getters with concrete security/model hints. start({}) runs explicit key-reply setup,then only the requested full mask. */
export function viatomOxy2EncryptedAutomaticDevice<
  const M extends ViatomOxy2AutomaticMapping,
  const N extends ViatomOxy2Model,
>(
  mapping: M &
    Record<Exclude<keyof M, keyof ViatomOxy2AutomaticMapping>, never>,
  input: Omit<ViatomOxy2EncryptedAutomaticOptions<N>, "signal">,
) {
  const o = snapshotOxy2Encrypted(input);
  return viatomAutomaticDevice<
    M,
    "oxy2-automatic-sdk139-key-reply",
    N,
    ReturnType<typeof oxy2EncryptedPolicy<N>>["sdkModelId"],
    "oxy2",
    ViatomOxy2EncryptedAutomaticConnection<N>
  >(mapping, o, oxy2EncryptedPolicy(o), (prepared, signal) =>
    createViatomOxy2EncryptedAutomatic({
      ...o,
      source: prepared.source,
      expectedInfoPayload: prepared.expectedInfoPayload,
      signal,
    }),
  );
}
