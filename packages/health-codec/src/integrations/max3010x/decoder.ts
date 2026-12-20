import type { Max3010xPacket } from '../../local/devices/models.js';
import { arrays, exact, packet, uint24, type DecoderSettings, type DeviceBytes, type DevicePacket } from '../../local/devices/types.js';

export function decodeMax3010x(input: DeviceBytes, settings?: DecoderSettings): Max3010xPacket[];

export function decodeMax3010x(input: DeviceBytes, settings: DecoderSettings = {}): DevicePacket[] {
  const v = exact(input, 195), samples = arrays(['red', 'infrared'], 32), bits = settings.adcBits ?? 24;
  if (![18, 19, 24].includes(bits)) throw new RangeError('adcBits must be 18, 19 or 24');
  const mask = 2 ** bits - 1, legacy = settings.max3010xLayout === 'legacy-alternating-pairs';
  if (settings.max3010xLayout && !['red-ir', 'legacy-alternating-pairs'].includes(settings.max3010xLayout)) throw new TypeError('Unknown MAX3010x layout');
  for (let i = 0; i < 32; i++) {
    const a = uint24(v, 1 + i * 6) & mask, b = uint24(v, 4 + i * 6) & mask;
    if (legacy) { const key = i % 2 ? 'red' : 'infrared', at = i % 2 ? i - 1 : i; samples[key][at] = a; samples[key][at + 1] = b; }
    else { samples.red[i] = a; samples.infrared[i] = b; }
  }
  return [{ ...packet(input, 'max3010x', samples, { adcBits: bits, layout: legacy ? 'legacy-alternating-pairs' : 'red-ir', dieTemperatureC: v.getUint8(194) <= 15 ? v.getInt8(193) + v.getUint8(194) / 16 : null, temperatureIntegerRaw: v.getInt8(193), temperatureFractionRaw: v.getUint8(194) }), counter: v.getUint8(0), nominalSampleRateHz: 96 }];
}
