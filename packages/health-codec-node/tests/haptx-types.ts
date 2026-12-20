import { decodeHaptxRosRecord, haptxRosTopic } from "health-codec/local/haptx";
import type {
  HaptxRosTypes,
  HaptxRosBrakeName,
  HaptxRosGroupName,
} from "health-codec/local/haptx";
declare const state: HaptxRosTypes["HaptxState"];
const r = decodeHaptxRosRecord("HaptxState", state),
  sec: number = r.data.th.header.stamp.sec,
  rotation: number = r.data.lf.transform.rotation.w;
const topic: "/haptx/rh/brake_state" = haptxRosTopic("rh", "brake_state");
const brake: HaptxRosBrakeName = "rh_ff",
  group: HaptxRosGroupName = "lh_palm_full";
// @ts-expect-error joint_angles is not part of this pinned ROS contract.
r.data.joint_angles;
// @ts-expect-error Unknown record names are not widened to arbitrary SDK functions.
decodeHaptxRosRecord("PneumaticFrame", {});
// @ts-expect-error Topic side identifiers use source rh/lh names.
haptxRosTopic("right", "hand_state");
// @ts-expect-error The service does not return a success flag.
const response: HaptxRosTypes["SetProfileResponse"] = { success: true };
void sec;
void rotation;
void topic;
void brake;
void group;
void response;
