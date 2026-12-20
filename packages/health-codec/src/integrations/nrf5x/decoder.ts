import { bytes, packet, type DecoderSettings, type DeviceBytes, type DevicePacket } from '../../local/devices/types.js';

export function decodeNrf5x(input: DeviceBytes, settings: DecoderSettings = {}): DevicePacket[] {
  if (input.byteLength < 2) throw new RangeError('nRF packet missing routing header');
  const data = bytes(input), id = data[0], payload = data.subarray(2);
  const decoded:DevicePacket[] = id === 2 || id === 3 ? decodeAds131m08(payload, settings) : id === 4 ? decodeMpu6050(payload) : id === 5 ? decodeMax3010x(payload, settings) : id === 6 ? decodeEnvironment(payload, settings) : [{ ...packet(input, 'nrf5x-unknown'), kind: 'unknown' as const }];
  for (const p of decoded) {
    p.metadata.route = id; p.metadata.routeCounter = data[1];
    if (id === 3 && p.samples) { p.samples = Object.fromEntries(Object.entries(p.samples).map(([k, value]) => [/^eeg\d+$/.test(k) ? `eeg${Number(k.slice(3)) + 8}` : k, value])); p.units = Object.fromEntries(Object.keys(p.samples).map(k => [k, 'count'])); p.stream = 'ads131m08-bank2'; }
  }
  return decoded;
}
import { decodeAds131m08 } from '../ads131m08/decoder.js';
import { decodeMpu6050 } from '../mpu6050/decoder.js';
import { decodeMax3010x } from '../max3010x/decoder.js';
import { decodeEnvironment } from '../bme280/decoder.js';
