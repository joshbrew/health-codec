/** Functional field declarations independently transcribed from the pinned ROS2 .msg/.srv sources. */
export const haptxRosSchema = Object.freeze({
  Time: { sec: "int32", nanosec: "nanosec" },
  Header: { stamp: "Time", frame_id: "string" },
  Vector3: { x: "float64", y: "float64", z: "float64" },
  Quaternion: { x: "float64", y: "float64", z: "float64", w: "float64" },
  Transform: { translation: "Vector3", rotation: "Quaternion" },
  TransformStamped: {
    header: "Header",
    child_frame_id: "string",
    transform: "Transform",
  },
  BiotacNormalized: { side: "string", values: "float64[5]", header: "Header" },
  FingerBrakeState: { name: "string[]", activated: "bool[]", header: "Header" },
  FullHandState: {
    brakes: "FingerBrakeState",
    tactors: "TactorState",
    tactor_groups: "TactorGroupState",
  },
  HaptxState: {
    th: "TransformStamped",
    ff: "TransformStamped",
    mf: "TransformStamped",
    rf: "TransformStamped",
    lf: "TransformStamped",
  },
  TactorGroupState: { tactor_group: "string[]", inflation: "float64[]" },
  TactorState: {
    tactor_id: "int32[]",
    inflation: "float64[]",
    header: "Header",
  },
  SetProfileRequest: { length: "float64", breadth: "float64" },
  SetProfileResponse: { message: "string" },
} as const);
for (const value of Object.values(haptxRosSchema)) Object.freeze(value);
