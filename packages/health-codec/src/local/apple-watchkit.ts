/** Optional watch/paired-phone host;no WatchKit SDK,WatchConnectivity,UIKit or Core Haptics is imported. */
export { connectWatchKitFeedback } from "../integrations/apple-haptics/watchkit-client.js";
export { watchKitFeedbackDevice } from "../integrations/apple-haptics/watchkit-device.js";
export {
  createWebKitWatchKitFeedbackBridge,
  type WatchKitFeedbackWebKitHost,
} from "../integrations/apple-haptics/watchkit-webkit.js";
export { WatchKitFeedbackError } from "../integrations/apple-haptics/watchkit-types.js";
export type * from "../integrations/apple-haptics/watchkit-types.js";
