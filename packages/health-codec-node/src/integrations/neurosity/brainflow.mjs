const eeg = { eeg: { preset: 0, field: 'eeg_channels' } };
export const neurosityBrainFlowProfiles = {
  'neurosity-crown': { boardId: 23, name: 'Neurosity Crown OSC', identityFields: ['serial_number'], metrics: eeg },
  'neurosity-notion-1': { boardId: 13, name: 'Neurosity Notion 1 OSC', identityFields: ['serial_number'], metrics: eeg },
  'neurosity-notion-2': { boardId: 14, name: 'Neurosity Notion 2 OSC', identityFields: ['serial_number'], metrics: eeg },
};
