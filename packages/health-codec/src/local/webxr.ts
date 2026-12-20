/** Independently optional,borrowed WebXR input haptics. No session/global/native call on import. */
export {
  connectWebXrHaptics,
  discoverWebXrInputs,
} from "../integrations/webxr/client.js";
export { webXrHapticsDevice } from "../integrations/webxr/device.js";
export { WebXrHapticsError } from "../integrations/webxr/types.js";
export type * from "../integrations/webxr/types.js";
