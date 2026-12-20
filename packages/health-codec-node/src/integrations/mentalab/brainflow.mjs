const metrics = { eeg: { preset: 0, field: 'eeg_channels' }, accelerometer: { preset: 1, field: 'accel_channels' }, gyroscope: { preset: 1, field: 'gyro_channels' }, temperature: { preset: 2, field: 'temperature_channels' } };
export const mentalabBrainFlowProfiles = {
  'mentalab-explore-4': { boardId: 44, name: 'Mentalab Explore 4', identityFields: ['mac_address'], metrics },
  'mentalab-explore-8': { boardId: 45, name: 'Mentalab Explore 8', identityFields: ['mac_address'], metrics },
};
