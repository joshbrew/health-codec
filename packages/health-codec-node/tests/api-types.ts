import { createHealthApi } from 'health-codec/api';
import { brainFlowDevice } from 'health-codec-node/brainflow';
import { lslDevice } from 'health-codec-node/lsl';
import { openTcpPort } from 'health-codec-node/ports';
const tcp = openTcpPort({ host: '127.0.0.1', port: 1234 });
void tcp.read().then((p) => {
  const raw: Uint8Array = p.bytes;
  void raw;
});
// @ts-expect-error a TCP endpoint requires an explicit port
openTcpPort({ host: '127.0.0.1' });
const health = createHealthApi({
  board: brainFlowDevice({
    eeg: { preset: 0, channels: ['row:1'] },
    ppg: { preset: 0, channels: ['row:24'] },
  }),
  inlet: lslDevice(['events']),
});
const board = health.device('board'),
  inlet = health.device('inlet');
void board.setup({
  libraryPath: '/explicit/path',
  source: { targetUserId: 'p', connectionId: 'c', deviceId: 'd', transport: 'brainflow' },
  boardId: -1,
});
void board.getPpg().then((result) => {
  if (result.status === 'ok') {
    const time: Float64Array = result.raw.timestamps;
    const values: Float64Array = result.data.ppg.channels[0].values;
    const row: `row:${number}` = result.raw.channels[0].key;
    void values;void row;
    // @ts-expect-error BrainFlow numeric rows never become LSL string samples.
    const strings:readonly string[]=result.raw.channels[0].values;void strings;
    const unknownDrop: null = result.raw.native.droppedSamples;
    void time;
    void unknownDrop;
  }
});
void board.api.connection().insertMarker(1, 0);
// @ts-expect-error BrainFlow has no LSL clock correction operation.
board.api.connection().clockCorrection();
void inlet.api.connection().clockCorrection();
// @ts-expect-error An LSL inlet has no BrainFlow software marker operation.
inlet.api.connection().insertMarker(1);
// @ts-expect-error An LSL inlet is not an outlet.
inlet.api.connection().push({});
// @ts-expect-error Native board setup requires actual board configuration and source identity.
void board.setup({ code: 'oauth' });
// @ts-expect-error Presets are the three native preset IDs.
brainFlowDevice({ ppg: { preset: 7 } });
// @ts-expect-error A native channel selector uses the explicit row:N vocabulary.
brainFlowDevice({ eeg: { preset: 0, channels: ['EEG1'] } });

void board.command('describe').then((result) => {
  if (result.status === 'ok') {
    const rows = result.data.descriptors[0].channels;
    const preset:0|1|2=result.data.descriptors[0].metadata.preset;void preset;
    void rows;
  }
});
void board.command('insertMarker', { value: 1, preset: 0 });
void inlet.command('clockCorrection').then((result) => {
  if (result.status === 'ok') {
    const offset: number = result.data.offsetSeconds;
    void offset;
  }
});
// @ts-expect-error Markers belong to BrainFlow rather than an LSL inlet.
inlet.command('insertMarker', { value: 1 });
// @ts-expect-error The marker value must be a finite native number at runtime, not a string.
board.command('insertMarker', { value: 'one' });
// @ts-expect-error A source selected by key keeps its exact SDK setup requirements for start.
health.start('board', { token: 'wrong workflow' });
