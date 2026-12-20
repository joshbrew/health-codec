const validateParams = (params, playback) => {
  if (playback) return;
  if (Object.keys(params).some((k) => !["serial_port", "timeout"].includes(k)))
    throw Error(
      "NeuroPawn5.23 ignores other_info gain; only serial_port and timeout are accepted by this profile",
    );
};
const eeg = { preset: 0, field: "eeg_channels" };
/** IMU positions are an audited native other_channels contract; units remain explicitly unknown. */
const motion = (positions) => ({
  preset: 0,
  field: "other_channels",
  positions,
  fieldCount: 11,
});
export const neuroPawnBrainFlowProfiles = {
  "neuropawn-knight": {
    boardId: 57,
    name: "NeuroPawn Knight",
    metrics: { eeg },
  },
  "neuropawn-knight-imu": {
    boardId: 66,
    name: "NeuroPawn Knight IMU",
    metrics: {
      eeg,
      accelerometer: motion([2, 3, 4]),
      gyroscope: motion([5, 6, 7]),
      magnetometer: motion([8, 9, 10]),
    },
  },
};
for (const p of Object.values(neuroPawnBrainFlowProfiles))
  Object.assign(p, {
    minimumLibraryVersion: "5.23.0",
    identityFields: ["serial_port"],
    allowDiscovery: false,
    validateParams,
  });
