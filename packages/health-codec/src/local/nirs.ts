/** Near-infrared source semantics;native LSL transport stays independently pluggable. */
export * from "../integrations/nirs/lsl.js";
export * from "../integrations/nirs/gateway.js";
export { nirxDevice, nirxConfig } from "../integrations/nirx/device.js";
export type {
  NirxSoftware,
  NirxPublisher,
  NirxConfig,
  NirxMappedConfig,
} from "../integrations/nirx/device.js";
export {
  artinisDevice,
  artinisConfig,
} from "../integrations/artinis/device.js";
export type {
  ArtinisConfig,
  ArtinisSoftware,
  ArtinisPublisher,
  ArtinisMappedConfig,
} from "../integrations/artinis/device.js";
