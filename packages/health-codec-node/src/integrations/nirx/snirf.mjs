import { nirxSnirfDevice as define } from "health-codec/files/nirx";
import { scopedSnirfFileDevice } from "../snirf/scoped-device.mjs";
/** Host-fixed readonly file worker;no path/identity/bound replacement at runtime. */
export function nirxSnirfDevice(options) {
  return scopedSnirfFileDevice(options, define);
}
