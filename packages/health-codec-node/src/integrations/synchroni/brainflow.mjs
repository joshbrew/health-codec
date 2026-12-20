const eeg = { preset: 0, field: "eeg_channels" },
  ecg = { preset: 0, field: "ecg_channels" };
/** Distinct native model descriptors. Shared EEG/ECG batches do not establish cross-signal hardware synchronization. */
export const synchroniBrainFlowProfiles = {
  "synchroni-trio": {
    boardId: 58,
    name: "Synchroni Sync-Trio",
    metrics: { eeg, ecg },
  },
  "synchroni-octo": {
    boardId: 59,
    name: "Synchroni Sync-Octo",
    metrics: { eeg, ecg },
  },
  "synchroni-ob5000max": {
    boardId: 60,
    name: "Synchroni OB5000MAX",
    metrics: { eeg },
  },
  "synchroni-neo": {
    boardId: 61,
    name: "Synchroni Sync-Neo",
    metrics: { eeg },
  },
  "synchroni-uno": {
    boardId: 62,
    name: "Synchroni Sync-Uno",
    metrics: { eeg },
  },
  "synchroni-ob3000": {
    boardId: 63,
    name: "Synchroni OB3000",
    metrics: { eeg, ecg },
  },
};
for (const profile of Object.values(synchroniBrainFlowProfiles)) {
  profile.identityFields = ["mac_address"];
  profile.allowDiscovery = false;
  profile.minimumLibraryVersion = "5.23.0";
}
