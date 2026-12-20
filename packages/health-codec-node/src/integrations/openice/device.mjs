import { openIceDevice as define } from "health-codec/clinical/openice";
import { connectOpenIce } from "./client.mjs";
/** Each declared common metric owns an independent native reader/cache/filter. */
export function openIceDevice(options) {
  return define({
    readers: options.readers,
    connect: (input, readers, signal) =>
      connectOpenIce({ ...input, readers, signal }),
  });
}
