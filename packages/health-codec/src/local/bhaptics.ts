/** Optional bHaptics Player adapter; never imports/downloads a vendor SDK. */
export { connectBhaptics } from "../integrations/bhaptics/client.js";
export type { BhapticsConnection } from "../integrations/bhaptics/client.js";
export { bhapticsDevice } from "../integrations/bhaptics/device.js";
export {
  BhapticsError,
  readBhapticsDevices,
  readBhapticsMappings,
} from "../integrations/bhaptics/input.js";
export type * from "../integrations/bhaptics/types.js";
