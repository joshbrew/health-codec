import { brainFlowDevice } from 'health-codec-node/brainflow';
import { recordEeg } from './record-eeg.mjs';

// Select the EEG rows from the board's preset 0 descriptor.
// Keep board-specific serial, Bluetooth or network parameters in params.
export function listenToEeg({
  libraryPath,
  source,
  boardId,
  params,
  channels,
  onBatch,
  signal,
}) {
  const driver = brainFlowDevice({ eeg: { preset: 0, channels } });
  const setup = {
    libraryPath,
    source,
    boardId,
    params,
    presets: [0],
    batchSamples: 128,
  };

  return recordEeg(driver, setup, { onBatch, signal });
}
