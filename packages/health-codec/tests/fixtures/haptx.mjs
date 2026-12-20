export const header = {
  stamp: { sec: -2, nanosec: 300000000 },
  frame_id: "operator",
};
export const stamped = {
  header,
  child_frame_id: "finger",
  transform: {
    translation: { x: -0, y: 2, z: 3 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  },
};
export function fixtures() {
  return {
    Time: structuredClone(header.stamp),
    Header: structuredClone(header),
    Vector3: { x: -0, y: NaN, z: Infinity },
    Quaternion: { x: 0, y: 0, z: 0, w: 1 },
    Transform: structuredClone(stamped.transform),
    TransformStamped: structuredClone(stamped),
    BiotacNormalized: {
      side: "source-defined",
      values: new Float64Array([1, 2, 3, 4, 5]),
      header: structuredClone(header),
    },
    FingerBrakeState: {
      name: ["rh_ff", "rh_mf"],
      activated: [true, false],
      header: structuredClone(header),
    },
    FullHandState: {
      brakes: { name: [], activated: [], header: structuredClone(header) },
      tactors: {
        tactor_id: [],
        inflation: [],
        header: structuredClone(header),
      },
      tactor_groups: { tactor_group: [], inflation: [] },
    },
    HaptxState: Object.fromEntries(
      ["th", "ff", "mf", "rf", "lf"].map((finger, i) => [
        finger,
        {
          ...structuredClone(stamped),
          header: { stamp: { sec: i, nanosec: i }, frame_id: "operator" },
          child_frame_id: finger,
        },
      ]),
    ),
    TactorGroupState: { tactor_group: ["lh_palm_top"], inflation: [0.2] },
    TactorState: {
      tactor_id: new Int32Array([1011, 1023]),
      inflation: new Float64Array([0.7, -0]),
      header: structuredClone(header),
    },
    SetProfileRequest: { length: 17, breadth: 8 },
    SetProfileResponse: { message: "driver-defined text" },
  };
}
