const eeg = { preset: 0, field: "eeg_channels" },
  emg = { preset: 0, field: "emg_channels" };
/** Explicit native model IDs; unavailable signal rows are not added to each model. */
export const antNeuroBrainFlowProfiles = {
  "ant-neuro-ee-410": {
    boardId: 24,
    name: "ANT Neuro EE410",
    metrics: { emg },
  },
  "ant-neuro-ee-411": {
    boardId: 25,
    name: "ANT Neuro EE411",
    metrics: { eeg },
  },
  "ant-neuro-ee-430": {
    boardId: 26,
    name: "ANT Neuro EE430",
    metrics: { eeg },
  },
  "ant-neuro-ee-211": {
    boardId: 27,
    name: "ANT Neuro EE211",
    metrics: { eeg },
  },
  "ant-neuro-ee-212": {
    boardId: 28,
    name: "ANT Neuro EE212",
    metrics: { eeg },
  },
  "ant-neuro-ee-213": {
    boardId: 29,
    name: "ANT Neuro EE213",
    metrics: { eeg },
  },
  "ant-neuro-ee-214": {
    boardId: 30,
    name: "ANT Neuro EE214",
    metrics: { eeg, emg },
  },
  "ant-neuro-ee-215": {
    boardId: 31,
    name: "ANT Neuro EE215",
    metrics: { eeg, emg },
  },
  "ant-neuro-ee-221": {
    boardId: 32,
    name: "ANT Neuro EE221",
    metrics: { eeg },
  },
  "ant-neuro-ee-222": {
    boardId: 33,
    name: "ANT Neuro EE222",
    metrics: { eeg },
  },
  "ant-neuro-ee-223": {
    boardId: 34,
    name: "ANT Neuro EE223",
    metrics: { eeg, emg },
  },
  "ant-neuro-ee-224": {
    boardId: 35,
    name: "ANT Neuro EE224",
    metrics: { eeg },
  },
  "ant-neuro-ee-225": {
    boardId: 36,
    name: "ANT Neuro EE225",
    metrics: { eeg, emg },
  },
  "ant-neuro-ee-511": {
    boardId: 51,
    name: "ANT Neuro EE511",
    metrics: { eeg, emg },
  },
};
for (const p of Object.values(antNeuroBrainFlowProfiles)) {
  p.identityFields = ["serial_number"];
  p.minimumLibraryVersion = "5.23.0";
}
