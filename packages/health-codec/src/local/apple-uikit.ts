/** Independently selected UIKit feedback;no Core Haptics,AHAP,Capacitor or native SDK import. */
export { connectUIKitFeedback } from "../integrations/apple-haptics/uikit-client.js";
export { uikitFeedbackDevice } from "../integrations/apple-haptics/uikit-device.js";
export {
  createWebKitUIKitFeedbackBridge,
  type UIKitFeedbackWebKitHost,
} from "../integrations/apple-haptics/uikit-webkit.js";
export { UIKitFeedbackError } from "../integrations/apple-haptics/uikit-types.js";
export type * from "../integrations/apple-haptics/uikit-types.js";
