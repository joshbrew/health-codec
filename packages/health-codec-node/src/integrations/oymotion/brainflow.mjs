/** Windows vendor-wrapper route. The wrapper ignores device selectors: discovery must be explicitly enabled. */
export const oymotionBrainFlowProfiles = {
  "oymotion-gforce-pro": {
    boardId: 16,
    name: "OYMotion gForcePro",
    identityFields: [],
    minimumLibraryVersion: "5.23.0",
    metrics: { emg: { preset: 0, field: "emg_channels" } },
  },
  "oymotion-gforce-dual": {
    boardId: 19,
    name: "OYMotion gForceDual",
    identityFields: [],
    minimumLibraryVersion: "5.23.0",
    metrics: { emg: { preset: 0, field: "emg_channels" } },
  },
};
