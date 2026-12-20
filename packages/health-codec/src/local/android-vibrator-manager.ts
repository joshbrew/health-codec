/** SDK31+ multi-motor Android haptics; native backend and trusted transport remain opt-in. */
export type * from "../integrations/android-haptics/envelope-types.js";
export { connectAndroidVibratorManager } from "../integrations/android-haptics/manager-client.js";
export { androidVibratorManagerDevice } from "../integrations/android-haptics/manager-device.js";
export { createAndroidVibratorManagerBridge } from "../integrations/android-haptics/manager-host.js";
export { AndroidVibratorError } from "../integrations/android-haptics/vibrator-types.js";
export type * from "../integrations/android-haptics/manager-types.js";
export type {
  AndroidVibratorEffect,
  AndroidVibratorFiniteEffect,
  AndroidVibratorPrimitive,
  AndroidVibratorCapabilities,
  AndroidVibratorEffectId,
  AndroidVibratorPrimitiveId,
  AndroidVibratorCancellation,
  AndroidVibratorNativeClose,
  AndroidVibratorClose,
  AndroidVibratorHost,
} from "../integrations/android-haptics/vibrator-types.js";
