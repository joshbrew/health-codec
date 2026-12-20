/** Paired Bluetooth Classic route, not GATT/Web Bluetooth. Explicit address works across native OS implementations. */
export const enophoneBrainFlowProfiles = {
  enophone: {
    boardId: 37,
    name: "Enophone",
    identityFields: ["mac_address"],
    allowDiscovery: false,
    minimumLibraryVersion: "5.23.0",
    metrics: { eeg: { preset: 0, field: "eeg_channels" } },
  },
};
