import { amtiBsfDevice as define, AmtiError } from "health-codec/files/amti";
import { nativeObject } from "../../transports/process/native-validation.mjs";
import { snapshotAmtiFile } from "./options.mjs";
import { openPinnedAmtiFile } from "./client.mjs";
/** One host-fixed path/source/profile/bound policy,with empty runtime setup. */
export function amtiBsfDevice(mapping, input) {
  const fixed = snapshotAmtiFile(input);
  if (fixed.signal !== undefined) throw new AmtiError("input");
  return define(mapping, {
    connect: (setup, signal) => {
      nativeObject(setup, [], AmtiError);
      return openPinnedAmtiFile(fixed, signal);
    },
  });
}
