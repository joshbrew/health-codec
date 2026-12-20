import { bytes, stateless } from '../../local/devices/types.js';
import {decodeAds131m08} from '../ads131m08/decoder.js';
import {decodeEnvironment} from '../bme280/decoder.js';
import {decodeMax3010x} from '../max3010x/decoder.js';
import {decodeMpu6050} from '../mpu6050/decoder.js';
import {decodeNrf5x} from './decoder.js';

import type { DeviceProfile } from '../../local/devices/profile-types.js';
export const nrfUuid = (n: number) => `000${n}cafe-b0ba-8bad-f00d-deadbeef0000`;
export const nrfBle = { streams: Object.fromEntries([['eeg', 2], ['ppg', 3], ['imu', 4], ['eeg2', 5], ['environment', 6]].map(([key, n]) => [key, { service: nrfUuid(0), characteristic: nrfUuid(Number(n)), delivery: 'packet' as const }])), write: { service: nrfUuid(0), characteristic: nrfUuid(1) } };
export function nrf(id: string, singleEnded = false): DeviceProfile { return { id, ble: nrfBle, serial: { baudRate: 115200, framing: 'nrf5x' }, createDecoder(stream, settings = {}) {
  const s = { ...settings, singleEnded };
  if (stream === 'serial') return stateless(p => decodeNrf5x(p, s));
  if (stream === 'eeg' || stream === 'eeg2') return stateless(p => {
    if (stream === 'eeg') return decodeAds131m08(p, s);
    return decodeNrf5x(new Uint8Array([3, 0, ...bytes(p)]), s);
  });
  if (stream === 'ppg') return stateless(p => decodeMax3010x(p, s));
  if (stream === 'imu') return stateless(decodeMpu6050);
  if (stream === 'environment') return stateless(p => decodeEnvironment(p, s));
  throw new TypeError('Unknown nRF stream');
} }; }
