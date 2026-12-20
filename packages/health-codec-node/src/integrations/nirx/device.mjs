import { nirxDevice as define } from "health-codec/local/nirx";
import { pinnedNirsLslDevice } from "../nirs/pinned-device.mjs";
/** Host-fixed optional native liblsl inlet;one shared owner/setup implementation. */
export function nirxDevice(config, options) {
  return pinnedNirsLslDevice(config, options, define);
}
