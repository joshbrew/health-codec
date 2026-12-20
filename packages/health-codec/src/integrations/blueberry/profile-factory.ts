import { stateless } from '../../local/devices/types.js';
import {decodeBlueberry} from './decoder.js';

import type { DeviceProfile } from '../../local/devices/profile-types.js';
export const blueberryService = '0f0e0d0c-0b0a-0908-0706-050403020100';
export function blueberry(two: boolean): DeviceProfile {
  const id = two ? 'blueberry2' : 'blueberry';
  return { id, ble: { namePrefix: 'blueberry', streams: two ? { long: { service: blueberryService, characteristic: '4f4e4d4c-4b6a-6968-6766-656463426160', delivery: 'packet' }, short: { service: blueberryService, characteristic: '4f4e4d4c-4b5a-5958-5756-555453425150', delivery: 'packet' } } : { data: { service: blueberryService, characteristic: '3f3e3d3c-3b3a-3938-3736-353433323130', delivery: 'packet' } }, write: { service: blueberryService, characteristic: '1f1e1d1c-1b1a-1918-1716-151413121110' } }, createDecoder(stream) { if (!(two ? ['long', 'short'] : ['data']).includes(stream)) throw new TypeError('Unknown Blueberry stream'); return stateless(p => decodeBlueberry(p, two ? `${id}-${stream}` : id)); } };
}
