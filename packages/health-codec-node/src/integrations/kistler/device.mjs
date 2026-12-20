import {
  kistlerDatDevice as define,
  KistlerError,
} from "health-codec/files/kistler";
import { nativeObject } from "../../transports/process/native-validation.mjs";
import { snapshotKistlerFile } from "./options.mjs";
import { openPinnedKistlerFile } from "./client.mjs";
/** One host-fixed path/source/profile/bound policy,with empty runtime setup. */
export function kistlerDatDevice(mapping, input) {
  const fixed = snapshotKistlerFile(input);
  if (fixed.signal !== undefined) throw new KistlerError("input");
  return define(mapping, {
    connect: (setup, signal) => {
      nativeObject(setup, [], KistlerError);
      return openPinnedKistlerFile(fixed, signal);
    },
  });
}
