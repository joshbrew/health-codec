import type { CognixionPacket } from '../../local/devices/models.js';
import { arrays, int24, packet, uint24, view, type DecoderSettings, type DeviceBytes, type DevicePacket } from '../../local/devices/types.js';
const eegKeys = (n: number) => Array.from({ length: n }, (_, i) => `eeg${i + 1}`);

export function decodeCognixion(input: DeviceBytes, settings?: DecoderSettings): CognixionPacket[];

export function decodeCognixion(input: DeviceBytes, settings: DecoderSettings = {}): DevicePacket[] {
  if (!input.byteLength || input.byteLength % 26 || input.byteLength > 26 * 7) throw new RangeError('Cognixion expects one to seven 26-byte records');
  const v = view(input), samples = arrays(eegKeys(8), input.byteLength / 26), counters = new Uint8Array(input.byteLength / 26), status = counters.slice();
  for (let s = 0; s < counters.length; s++) {
    counters[s] = v.getUint8(s * 26); status[s] = v.getUint8(s * 26 + 25);
    for (let c = 0; c < 8; c++) samples[`eeg${c + 1}`][s] = (settings.cognixionSigned ? int24 : uint24)(v, s * 26 + 1 + c * 3);
  }
  return [{ ...packet(input, 'cognixion-one', samples, { counters, status, representation: settings.cognixionSigned ? 'signed-24-be-explicit' : 'unsigned-24-be-unscaled' }), counter: counters[0], nominalSampleRateHz: 250 }];
}
