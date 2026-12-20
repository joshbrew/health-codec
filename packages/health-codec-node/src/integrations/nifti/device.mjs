import { niftiDevice as defineNifti } from "health-codec/files/nifti";
import { openNiftiFile } from "./client.mjs";
/** Node implementation of the same common finite-file workflow. */
export function niftiDevice(options = {}) {
  return defineNifti({
    ...options,
    open: (input, signal) => openNiftiFile({ ...input, signal }),
  });
}
