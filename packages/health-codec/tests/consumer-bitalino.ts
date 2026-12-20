import { createHealthApi } from '../dist/api/index.js';
import { bitalinoDevice, type BitalinoPort } from '../dist/local/bitalino.js';
declare const port: BitalinoPort;
const source = { targetUserId: 'u', connectionId: 'c', deviceId: 'd', transport: 'serial' };
const def = bitalinoDevice('bitalino-2', { ecg: [0], emg: [1] }, { sampleRateHz: 1000, source, openPort: () => port });
const board = createHealthApi({ sensor: def }).device('sensor');await board.start({});
const result = await board.getEcg();
if (result.status === 'ok') {
  const counts: Uint16Array = result.data.ecg.analog[0].counts;
  const counter: Uint8Array = result.raw.sequences;
  const unknownLoss: null = result.raw.counter.exactDroppedSamples;
  void counts;void counter;void unknownLoss;
}
const state = await board.api.connection().getState();const battery: number = state.battery;void battery;
board.api.connection().setDigitalOutputs([1, 0]);
// @ts-expect-error Modern BITalino has two digital output commands.
board.api.connection().setDigitalOutputs([1, 0, 0, 1]);
const legacy = createHealthApi({ old: bitalinoDevice('bitalino-1', { eeg: [0] }, { sampleRateHz: 100 }) }).device('old');
// @ts-expect-error No native state query on the original generation.
legacy.api.connection().getState();
// @ts-expect-error PWM is absent on the original generation.
legacy.api.connection().setPwm(100);
// @ts-expect-error ADC channel IDs are explicit 0..5.
bitalinoDevice('bitalino-2', { ecg: [8] }, { sampleRateHz: 1000 });
