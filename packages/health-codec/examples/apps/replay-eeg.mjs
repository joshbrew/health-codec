import { readFile } from 'node:fs/promises';
import { edfDevice } from 'health-codec/files/edf-device';
import { recordEeg } from './record-eeg.mjs';

// Only this part depends on the recording format and this file's header.
const fixture = new URL('../../dist/examples/sample.edf', import.meta.url);
const input = new Uint8Array(await readFile(fixture));

const driver = edfDevice(
  { eeg: [{ signalIndex: 0, label: 'EEG C3' }] },
  {
    format: 'edf',
    physical: false,
    source: {
      targetUserId: 'demo',
      deviceId: 'synthetic-edf',
      connectionId: crypto.randomUUID(),
      transport: 'file',
    },
    open: () => ({ input }),
  },
);

// The file has eight samples. The last batch contains two.
const stats = await recordEeg(
  driver,
  {},
  {
    batchSize: 3,

    onBatch(batch) {
      console.log(batch.count, 'samples', batch.channels[0].values);
    },
  },
);

console.log('Total samples per channel', stats.total);
