/** Explicit controller-locality haptics. Native SDK host is separately selected. */
export {
  connectGameControllerHaptics,
  discoverGameControllers,
} from "../integrations/apple-haptics/gamecontroller-client.js";
export { gameControllerHapticsDevice } from "../integrations/apple-haptics/gamecontroller-device.js";
export {
  createWebKitGameControllerHapticsBridge,
  type GameControllerHapticsWebKitHost,
} from "../integrations/apple-haptics/gamecontroller-webkit.js";
export { AppleHapticsError } from "../integrations/apple-haptics/native-types.js";
export type * from "../integrations/apple-haptics/gamecontroller-types.js";
