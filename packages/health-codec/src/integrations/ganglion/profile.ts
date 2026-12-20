import {createGanglionDecoder} from './decoder.js';

import type { DeviceProfile } from '../../local/devices/profile-types.js';
import { text } from '../../local/devices/profile-helpers.js';

/** ganglion transport endpoints,commands and decoder selection. */
export const profile:DeviceProfile={ id: 'ganglion', ble: { namePrefix: 'Ganglion', streams: { data: { service: '0000fe84-0000-1000-8000-00805f9b34fb', characteristic: '2d30c082-f39f-4ce6-923f-3484ea480596', delivery: 'packet' } }, write: { service: '0000fe84-0000-1000-8000-00805f9b34fb', characteristic: '2d30c083-f39f-4ce6-923f-3484ea480596' } }, commands: { start: text('b'), stop: text('s') }, createDecoder: (_, settings = {}) => createGanglionDecoder(settings) };
