import { stateless } from '../../local/devices/types.js';
import {decodeFreeEeg} from './decoder.js';

import { nusBle } from '../../local/devices/profile-helpers.js';

import type { DeviceProfile } from '../../local/devices/profile-types.js';
export function free(channels: 16 | 32 | 128, optical = false): DeviceProfile { return { id: `freeeeg${channels}${optical ? '-optical' : ''}`, ble: channels === 16 ? nusBle('freeeeg16') : undefined, serial: { baudRate: optical ? 1000000 : channels === 16 ? 115200 : 921600, framing: `freeeeg${channels}` }, createDecoder(stream) { if (!['data', 'serial'].includes(stream)) throw new TypeError('Unknown FreeEEG stream'); return stateless(p => decodeFreeEeg(p, channels)); } }; }
