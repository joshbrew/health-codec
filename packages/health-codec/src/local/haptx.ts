/** Research ROS2 records and passive common host. Proprietary HaptX SDK/native device access remains documentation-gated. */
export * from "../integrations/haptx/ros/types.js";
export {
  decodeHaptxRosRecord,
  HaptxRosError,
} from "../integrations/haptx/ros/reader.js";
export { haptxRosSchema } from "../integrations/haptx/ros/schema.js";
export * from "../integrations/haptx/ros/device-types.js";
export {
  haptxRosDevice,
  HaptxRosDeviceError,
} from "../integrations/haptx/ros/device.js";
import type { HaptxRosSide } from "../integrations/haptx/ros/types.js";
import { HaptxRosError } from "../integrations/haptx/ros/reader.js";
export type HaptxRosControlChannel =
  "brake_state" | "tactor_state" | "tactor_group_state" | "hand_state";
/** Exact README control topic convention. No sensor/service endpoints or model compatibility are inferred. Does not publish. */
export function haptxRosTopic<
  S extends HaptxRosSide,
  C extends HaptxRosControlChannel,
>(side: S, channel: C): `/haptx/${S}/${C}` {
  if (
    !["rh", "lh"].includes(side) ||
    ![
      "brake_state",
      "tactor_state",
      "tactor_group_state",
      "hand_state",
    ].includes(channel)
  )
    throw new HaptxRosError("input");
  return `/haptx/${side}/${channel}`;
}
