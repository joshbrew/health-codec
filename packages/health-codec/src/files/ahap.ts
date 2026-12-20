/** Independently selected native Apple AHAP file codec. Does not load an Apple framework. */
export {
  readAhap,
  writeAhap,
  AhapError,
} from "../integrations/apple-haptics/ahap.js";
export type * from "../integrations/apple-haptics/types.js";
