export const galeaBrainFlowProfiles = {
  galea: {
    boardId: 3,
    name: "OpenBCI Galea",
    minimumLibraryVersion: "5.23.0",
    identityFields: ["ip_address"],
    metrics: {
      eeg: { preset: 0, field: "eeg_channels" },
      emg: { preset: 0, field: "emg_channels" },
      eog: { preset: 0, field: "eog_channels" },
      eda: { preset: 1, field: "eda_channels" },
      ppg: { preset: 1, field: "ppg_channels" },
      temperature: { preset: 1, field: "temperature_channels" },
      accelerometer: { preset: 1, field: "accel_channels" },
      gyroscope: { preset: 1, field: "gyro_channels" },
      magnetometer: { preset: 1, field: "magnetometer_channels" },
    },
  },
};
