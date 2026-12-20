import { nirsitSnirfDevice as define } from "health-codec/files/obelab";
import { scopedSnirfFileDevice } from "../snirf/scoped-device.mjs";
/** Host-fixed optional readonly HDF5 worker;shared subject/path/bounds logic. */
export function nirsitSnirfDevice(options) {
  return scopedSnirfFileDevice(options, define);
}
