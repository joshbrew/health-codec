/** Reverse TCP is a local listening address, never a device identity selector. Preparation resets the ADC. */
export const bioListenerBrainFlowProfiles = {
  biolistener: {
    boardId: 64,
    name: "BioListener8",
    minimumLibraryVersion: "5.23.0",
    identityFields: [],
    allowDiscovery: true,
    localListener: {
      addressField: "ip_address",
      portField: "ip_port",
      maxPortAttempts: 200,
    },
    validateParams(params, playback) {
      if (playback) return;
      const address = params.ip_address;
      if (
        typeof address !== "string" ||
        !/^(?:\d{1,3}\.){3}\d{1,3}$/.test(address) ||
        address
          .split(".")
          .some((p) => Number(p) > 255 || String(Number(p)) !== p)
      )
        throw Error(
          "BioListener requires an explicit local IPv4 bind address; it does not select a device",
        );
      if (
        !Number.isInteger(params.ip_port) ||
        params.ip_port < 1 ||
        params.ip_port > 65336
      )
        throw Error(
          "BioListener requires an explicit local starting port with room for its200-port search",
        );
      if (
        Object.keys(params).some(
          (k) => !["ip_address", "ip_port", "timeout"].includes(k),
        ) ||
        (params.timeout !== undefined &&
          (!Number.isInteger(params.timeout) ||
            params.timeout < 2 ||
            params.timeout > 60))
      )
        throw Error(
          "Unsupported BioListener setup; explicit bind address,port and optional2..60second timeout only",
        );
    },
    metrics: {
      eeg: { preset: 0, field: "eeg_channels" },
      emg: { preset: 0, field: "emg_channels" },
      ecg: { preset: 0, field: "ecg_channels" },
      eog: { preset: 0, field: "eog_channels" },
      accelerometer: { preset: 1, field: "accel_channels" },
      gyroscope: { preset: 1, field: "gyro_channels" },
      temperature: { preset: 1, field: "temperature_channels" },
    },
  },
};
