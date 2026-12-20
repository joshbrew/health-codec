import { createHealthApi } from 'health-codec/api';
import { brainFlowProfileDevice, groupBrainFlowProfileBatch, brainFlowProfiles } from 'health-codec-node/profiles';
const source = brainFlowProfileDevice('emotibit', { metrics: ['ppg', 'eda', 'temperature'] });
const device = createHealthApi({ sensor: source }).device('sensor');
const result = await device.getPpg();
if (result.status === 'ok') {
  const values: Float64Array = result.data.ppg.channels[0].values;
  const together = groupBrainFlowProfileBatch(result.raw, device.api.profile());
  const slow: Float64Array | undefined = together.data.temperature?.channels[0].values;
  // @ts-expect-error Profile cannot invent an EEG stream.
  together.data.eeg;
  void values;void slow;
}
device.api.connection().insertMarker(1, 1);
// @ts-expect-error EmotiBit has no EEG metric in this profile.
brainFlowProfileDevice('emotibit', { metrics: ['eeg'] });
// @ts-expect-error The EEG Callibri mode is not the EMG mode.
brainFlowProfileDevice('callibri-eeg', { metrics: ['emg'] });
// @ts-expect-error The chosen board belongs to the profile, not setup.
device.start({ source: { targetUserId: 'u', connectionId: 'c', deviceId: 'd', transport: 'brainflow' }, libraryPath: 'x', boardId: 1 });
const field: string = brainFlowProfiles.emotibit.metrics.ppg.field;void field;
const descriptions = await device.api.connection().ready;
const nativePpgRows: readonly number[] | undefined = descriptions.descriptors[0].metadata.description.ppg_channels;
const nativeRate: number = descriptions.descriptors[0].metadata.description.sampling_rate;
// @ts-expect-error Native EEG row indices are numbers, not an invented waveform array.
const textRows: readonly string[] | undefined = descriptions.descriptors[0].metadata.description.eeg_channels;
void nativePpgRows;void nativeRate;void textRows;
