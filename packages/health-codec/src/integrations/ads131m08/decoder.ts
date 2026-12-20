import type { Ads131m08Packet } from '../../local/devices/models.js';
import { arrays, bytes, int24, packet, view, type DecoderSettings, type DeviceBytes, type DevicePacket } from '../../local/devices/types.js';
const eegKeys = (n: number) => Array.from({ length: n }, (_, i) => `eeg${i + 1}`);

export function decodeAds131m08(input: DeviceBytes, settings?: DecoderSettings): Ads131m08Packet[];

export function decodeAds131m08(input: DeviceBytes, settings: DecoderSettings = {}): DevicePacket[] {
  if (input.byteLength < 225 || input.byteLength > 256) throw new RangeError('ADS131M08 expects nine 25-byte samples and at most 31 status bytes');
  const v = view(input), keys = eegKeys(8), samples = arrays(keys, 9), counters = new Uint8Array(9);
  for (let s = 0; s < 9; s++) {
    for (let c = 0; c < 8; c++) samples[keys[c]][s] = int24(v, s * 25 + c * 3) + (settings.singleEnded ? 8388608 : 0);
    counters[s] = v.getUint8(s * 25 + 24);
  }
  return [{ ...packet(input, 'ads131m08', samples, { counters, status: bytes(input).slice(225), representation: settings.singleEnded ? 'legacy-offset-binary' : 'signed-24-be' }), counter: counters[0], nominalSampleRateHz: 250 }];
}
