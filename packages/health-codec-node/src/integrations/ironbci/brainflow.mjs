/** BrainFlow5.23 FreeEEG-backed IronBCI32; no implicit port discovery or ignored gain controls. */
export const ironBciBrainFlowProfiles = {
  "ironbci-32": {
    boardId: 65,
    name: "IronBCI32",
    minimumLibraryVersion: "5.23.0",
    identityFields: ["serial_port"],
    allowDiscovery: false,
    validateParams(params, playback) {
      if (playback) return;
      if (
        Object.keys(params).some((k) => !["serial_port", "timeout"].includes(k))
      )
        throw Error(
          "IronBCI profile accepts only serial_port and timeout; native gain/configuration fields are not implemented",
        );
    },
    metrics: {
      eeg: { preset: 0, field: "eeg_channels" },
      emg: { preset: 0, field: "emg_channels" },
      ecg: { preset: 0, field: "ecg_channels" },
    },
  },
};
