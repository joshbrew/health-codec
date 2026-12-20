/** Android/Wear UI feedback only;native SDK/transport is opt-in. */
export { connectAndroidViewFeedback } from "../integrations/android-haptics/view-client.js";
export { androidViewFeedbackDevice } from "../integrations/android-haptics/view-device.js";
export { createAndroidViewFeedbackBridge } from "../integrations/android-haptics/view-host.js";
export { androidViewFeedbackConstants } from "../integrations/android-haptics/view-catalog.js";
export { AndroidViewFeedbackError } from "../integrations/android-haptics/view-types.js";
export type * from "../integrations/android-haptics/view-types.js";
export {
  createAndroidViewFeedbackPortHost,
  waitForAndroidViewFeedbackHost,
  installAndroidViewFeedbackBootstrap,
} from "../integrations/android-haptics/view-port.js";
export type * from "../integrations/android-haptics/view-port.js";
