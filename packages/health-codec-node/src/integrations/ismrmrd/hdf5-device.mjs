import { ismrmrdHdf5Device as defineDevice } from "health-codec/files/ismrmrd-hdf5";
import { openIsmrmrdHdf5File } from "./hdf5-client.mjs";
export function ismrmrdHdf5Device() {
  return defineDevice({
    open: (input, signal) => openIsmrmrdHdf5File({ ...input, signal }),
  });
}
