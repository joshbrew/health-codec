/** Optional Core Haptics access. No Swift,WebKit,Capacitor or other device is imported. */
export { connectAppleHaptics } from "../integrations/apple-haptics/native-client.js";
export { appleHapticsDevice } from "../integrations/apple-haptics/device.js";
export {
  createWebKitCoreHapticsBridge,
  type CoreHapticsWebKitHost,
} from "../integrations/apple-haptics/webkit.js";
export { AppleHapticsError } from "../integrations/apple-haptics/native-types.js";
export type * from "../integrations/apple-haptics/native-types.js";
