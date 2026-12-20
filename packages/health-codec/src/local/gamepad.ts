/** Optional ordinary browser Gamepad output. No window access/output on import or registration. */
export {
  connectGamepadHaptics,
  discoverGamepads,
} from "../integrations/gamepad/client.js";
export { gamepadHapticsDevice } from "../integrations/gamepad/device.js";
export { GamepadHapticsError } from "../integrations/gamepad/types.js";
export type * from "../integrations/gamepad/types.js";
