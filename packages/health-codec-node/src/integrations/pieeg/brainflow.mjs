export const pieegBrainFlowProfiles = {
  pieeg: {
    boardId: 56,
    name: "PiEEG",
    minimumLibraryVersion: "5.23.0",
    identityFields: ["serial_port"],
    allowDiscovery: false,
    metrics: { eeg: { preset: 0, field: "eeg_channels" } },
  },
};
