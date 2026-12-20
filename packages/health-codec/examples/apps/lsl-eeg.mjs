import { lslDevice } from 'health-codec-node/lsl';
import { recordEeg } from './record-eeg.mjs';

// Select one numeric EEG publisher by its resolved UID.
// source contains the authorized user, device and connection identities.
export function listenToEeg({ libraryPath, source, uid, onBatch, signal }) {
  const driver = lslDevice(['eeg']);
  const setup = {
    libraryPath,
    source,
    selector: { property: 'uid', value: uid },
    batchSamples: 128,
  };

  return recordEeg(driver, setup, { onBatch, signal });
}
