/** Explicit passive native RF callback snapshots only;no USB/SDK/PLUS backend is loaded. */
export { IntersonRfError } from "../integrations/interson/types.js";
export type {
  IntersonRfFormat,
  IntersonRfOptions,
  IntersonRfFrame,
} from "../integrations/interson/types.js";
export { decodeIntersonRf } from "../integrations/interson/rf.js";
export type * from "../integrations/interson/source-types.js";
export { openIntersonRfSource } from "../integrations/interson/source.js";
export { intersonRfDevice } from "../integrations/interson/device.js";
