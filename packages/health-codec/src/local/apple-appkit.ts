/** Optional Mac UI feedback. No AppKit SDK,other Apple source,Node or backend is loaded here. */
export { connectAppKitFeedback } from "../integrations/apple-haptics/appkit-client.js";
export { appKitFeedbackDevice } from "../integrations/apple-haptics/appkit-device.js";
export {
  createWebKitAppKitFeedbackBridge,
  type AppKitFeedbackWebKitHost,
} from "../integrations/apple-haptics/appkit-webkit.js";
export { AppKitFeedbackError } from "../integrations/apple-haptics/appkit-types.js";
export type * from "../integrations/apple-haptics/appkit-types.js";
