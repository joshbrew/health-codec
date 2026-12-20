/** Athena's optical rows are native optics, not the legacy Muse PPG stream or derived hemoglobin. */
export const museBrainFlowProfiles = {
  "muse-s-athena": {
    boardId: 67,
    name: "Muse S Athena",
    identityFields: ["mac_address", "serial_number"],
    minimumLibraryVersion: "5.22.0",
    metrics: {
      eeg: { preset: 0, field: "eeg_channels" },
      accelerometer: { preset: 1, field: "accel_channels" },
      gyroscope: { preset: 1, field: "gyro_channels" },
      nirs: { preset: 2, field: "optical_channels" },
    },
  },
};
