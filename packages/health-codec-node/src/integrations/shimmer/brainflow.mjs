/** BrainFlow5.23's Shimmer3 driver is HW3/SPP only. Shimmer3R is explicitly rejected by the driver.
 * Native row names are SDK semantics: ExG ADC counts are labelled ECG;GSR is already converted/clamped by the SDK.
 * Other/battery/marker/software timestamp rows remain in raw; no raw PPG or compensated temperature is inferred. */
export const shimmerBrainFlowProfiles = {
  shimmer3: {
    boardId: 68,
    name: "Shimmer3 (BrainFlow SPP)",
    identityFields: ["serial_port"],
    allowDiscovery: false,
    minimumLibraryVersion: "5.23.0",
    metrics: {
      accelerometer: { preset: 0, field: "accel_channels" },
      gyroscope: { preset: 0, field: "gyro_channels" },
      magnetometer: { preset: 0, field: "magnetometer_channels" },
      ecg: { preset: 0, field: "ecg_channels" },
      eda: { preset: 0, field: "eda_channels" },
      temperature: { preset: 0, field: "temperature_channels" },
    },
  },
};
