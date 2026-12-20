import { ViatomError } from "../../types.js";
import { snapshotViatomA5Binding } from "../../a5-binding.js";
import { createViatomDemandSession } from "../../client.js";
import { viatomBound } from "../../codec.js";
import {
  decodeViatomOxyA5Config,
  decodeViatomOxyA5Parameters,
  decodeViatomOxyA5Live,
} from "./codec.js";
import { viatomOxyModelProfiles } from "../profiles.js";
import type { ViatomOxyModel } from "../types.js";
import type { ViatomOxyA5Options, ViatomOxyA5Connection } from "./types.js";
export function snapshotOxyA5<M extends ViatomOxyModel>(
  input: ViatomOxyA5Options<M>,
): ViatomOxyA5Options<M> {
  if (
    !input ||
    input.profile !== "oxy-a5-demand-sdk139-plaintext" ||
    !Object.hasOwn(viatomOxyModelProfiles, input.model) ||
    ["streams", "responseCounter", "authentication"].some((k) =>
      Object.hasOwn(input, k),
    ) ||
    (input.fileAccess !== undefined &&
      (!input.fileAccess ||
        input.fileAccess.mode !== "host-prepared-plaintext"))
  )
    throw new ViatomError("input");
  if (input.fileAccess) viatomBound(input.fileAccess.maxChunkBytes, 1, 512);
  return {
    ...input,
    ...snapshotViatomA5Binding(input),
  } as ViatomOxyA5Options<M>;
}
/** Start only the selected common-Oxy A5 plaintext edition;await ready,close in finally.
 * Setup performs E1 identity only. The caller selects the independently established radio/firmware edition;
 * no chooser,classic/FE60 fallback,automatic stream/auth/clock/config/measurement writes or hidden polling.
 * Native files retain F1/F2/F3/F4 envelopes but common Oxy finalized bodies need the selected classic Oxy reader. */
export function createViatomOxyA5<const M extends ViatomOxyModel>(
  input: ViatomOxyA5Options<M>,
): ViatomOxyA5Connection<M> {
  const o = snapshotOxyA5(input),
    c = createViatomDemandSession(
      { ...o, family: "oxy2" },
      {
        configuration: decodeViatomOxyA5Config,
        parameters: decodeViatomOxyA5Parameters,
        live: (_family, _command, bytes) => decodeViatomOxyA5Live(bytes),
      },
    );
  return Object.freeze<ViatomOxyA5Connection<M>>({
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
        productFamily: "common-oxy",
        radio: "e8fb",
        identity: "selected-link-and-stable-binary-info",
        storedOximetryFamily: "oxy",
      };
    },
  });
}
