import { createHealthApi } from '../dist/api/index.js';
import { neurosityDevice, decodeNeurosityBluetooth, type NeurositySdk, type NeurosityEpoch, type NeurosityPsd } from '../dist/local/neurosity.js';
declare const sdk: NeurositySdk & { getNativeLog(code: number): string };
const definition = neurosityDevice({ createClient: () => sdk, dispose: async () => {}, eeg: 'psd' });
const board = createHealthApi({ crown: definition }).device('crown');
await board.start({ deviceId: 'explicit', authenticate: async client => { const log: string = client.getNativeLog(1);void log; } });
const value = await board.getEeg();
if (value.status === 'ok') {
  const psd: NeurosityPsd = value.data.eeg;void psd;
  // @ts-expect-error PSD does not masquerade as a raw epoch.
  const epoch: NeurosityEpoch = value.data.eeg;void epoch;
}
const nativeLog: string = board.api.connection().sdk.getNativeLog(1);void nativeLog;
const parsed = decodeNeurosityBluetooth(new ArrayBuffer(26), { channelNames: ['a', 'b'], sampleRateHz: 250 });
const exact: bigint = parsed.timestampsMs[0];void exact;
// @ts-expect-error Native tools retain their specific signature.
board.api.connection().sdk.getNativeLog('bad');
// @ts-expect-error No second alias for native tools.
board.specific;
