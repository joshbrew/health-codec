/** Direct Android/Wear actuator; native backend is explicitly selected by the host application. */
export { connectAndroidVibrator } from "../integrations/android-haptics/vibrator-client.js";
export { androidVibratorDevice } from "../integrations/android-haptics/vibrator-device.js";
export { createAndroidVibratorBridge } from "../integrations/android-haptics/vibrator-host.js";
export { AndroidVibratorError } from "../integrations/android-haptics/vibrator-types.js";
export type * from "../integrations/android-haptics/vibrator-types.js";
