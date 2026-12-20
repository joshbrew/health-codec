import {
  tekscanMovieDevice as define,
  TekscanError,
} from "health-codec/files/tekscan";
import { nativeObject } from "../../transports/process/native-validation.mjs";
import { snapshotTekscanFile } from "./options.mjs";
import { openPinnedTekscanFile } from "./client.mjs";
/** Host-fixed file/source/pins/bounds. Empty startup cannot replace them. */
export function tekscanMovieDevice(mapping, input) {
  const fixed = snapshotTekscanFile(input);
  if (fixed.signal !== undefined) throw new TekscanError("input");
  return define(mapping, {
    connect: (setup, signal) => {
      nativeObject(setup, [], TekscanError);
      return openPinnedTekscanFile(fixed, signal);
    },
  });
}
