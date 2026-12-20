import { artinisSnirfDevice as define } from "health-codec/files/artinis";
import { scopedSnirfFileDevice } from "../snirf/scoped-device.mjs";
/** Host-fixed optional readonly HDF5 worker. Empty setup cannot change path/subject/bounds. */
export function artinisSnirfDevice(options) {
  return scopedSnirfFileDevice(options, define);
}
