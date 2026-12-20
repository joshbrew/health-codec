import { createHealthApi, consumeHealthStream } from 'health-codec/api';
import { heartRateDevice, serialDevice } from 'health-codec/api/local';
import { edfDevice } from 'health-codec/files/edf-device';
import { createOuraDataClient } from 'health-codec/cloud/oura';
import { ouraDevice } from 'health-codec/api/sources';
import { lslDevice } from 'health-codec-node/lsl';
import { brainFlowDevice } from 'health-codec-node/brainflow';
import type { RemoteHealthDevice } from 'health-codec/api/remote';

declare const recordingBytes: Blob;
const source = { targetUserId: 'owner', connectionId: 'test', deviceId: 'source', transport: 'fixture' };
const client = createOuraDataClient({ request: async () => ({ data: {}, headers: {} }) });
const health = createHealthApi({
  strap: heartRateDevice(),
  serial: serialDevice(['ppg']),
  inlet: lslDevice(['eeg']),
  board: brainFlowDevice({ eeg: { preset: 0, channels: ['row:1'] } }),
  ring: ouraDevice(client),
  file: edfDevice({ eeg: [{ signalIndex: 0, label: 'EEG C3' }] }, {
    source, format: 'edf', open: () => ({ input: recordingBytes }),
  }),
});

async function checkPublicTypes() {
  const strap = await health.start('strap', { targetUserId: 'owner', connectionId: 'serial-or-ble' });
  await consumeHealthStream(strap.stream('heartRate'), (r) => {
    if (r.status !== 'ok') return false;
    const bpm: number = r.raw.hr;
    return bpm > 0 && r.data.heartRate.rrIntervalsMs.length > 0;
  });
  await strap.api.connection().close();

  const ppg = await health.device('serial').getPpg();
  if (ppg.status === 'ok') {
    const rate: number = ppg.data.ppg.sampleRateHz;
    const clock: string = ppg.raw.clockId;
    void [rate, clock];
  }

  const inlet = await health.start('inlet', { libraryPath: '/lsl', source, selector: { property: 'uid', value: 'publisher' } });
  const correction = await inlet.api.connection().clockCorrection();
  const offset: number = correction.offsetSeconds;
  const lsl = await inlet.getEeg();
  if (lsl.status === 'ok') {
    const times: Float64Array = lsl.raw.timestamps;
    void [offset, times];
  }

  const board = await health.start('board', { libraryPath: '/board', source, boardId: -1 });
  const brainflow = await board.getEeg();
  if (brainflow.status === 'ok') {
    const stream: `brainflow:${0 | 1 | 2}` = brainflow.raw.streamId;
    const values: Float64Array = brainflow.data.eeg.channels[0].values;
    void [stream, values];
  }
  await board.api.connection().insertMarker(7, 0);
  // @ts-expect-error The marker preset is a literal 0, 1, or 2.
  await board.command('insertMarker', { value: 7, preset: 3 });

  const ring = await health.start('ring');
  const originalClient: typeof client = ring.api;
  const sleep = await ring.getSleep({ start: '2026-11-13', fields: ['id'] });
  if (sleep.status === 'ok') {
    const next: string | null | undefined = sleep.raw.next_token;
    void [originalClient, next];
  }

  const file = await health.start('file', {});
  const header = file.api.connection().metadata();
  const eeg = await file.getEeg();
  if (eeg.status === 'ok') {
    const units: string = header.signals[0].unit;
    const counts: Int16Array | Int32Array = eeg.data.eeg.channels[0].digital;
    void [units, counts];
  }
  await health.close();
}
void checkPublicTypes;

function checkStreamTypes(remote: RemoteHealthDevice<ReturnType<typeof heartRateDevice>>) {
  remote.subscribe('heartRate', (measurement, reading) => {
    const bpm: number = measurement.hr;
    const intervals: Float64Array = reading.raw.rrIntervalsMs;
    return bpm > 0 && intervals.length > 0;
  });
  remote.record('heartRate', { batchSize: 10 });
  health.device('serial').record('ppg', {
    select(block) {
      const rate: number = block.sampleRateHz;
      return { ...block, sampleRateHz: rate };
    },
  });
  health.device('inlet').subscribe('eeg', (batch) => {
    const timestamps: Float64Array = batch.timestamps;
    return timestamps.length > 0;
  });
  health.device('board').record('eeg', {
    batchSize: 100,
    onBatch(batch) {
      const times: Float64Array = batch.timestampsMs;
      void times;
    },
  });
  health.device('file').record('eeg');
  // @ts-expect-error The selected board only has an EEG route.
  health.device('board').record('ppg');
  // @ts-expect-error History queries do not expose a live sleep stream.
  health.device('ring').subscribe('sleep', () => {});
}
void checkStreamTypes;
