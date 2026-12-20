import { artinisDevice as define } from "health-codec/local/artinis";
import { pinnedNirsLslDevice } from "../nirs/pinned-device.mjs";
/** Host-fixed optional native liblsl inlet;one shared owner/setup implementation. */
export function artinisDevice(config, options) {
  return pinnedNirsLslDevice(config, options, define);
}
