import { stateless } from '../../local/devices/types.js';

import {decodeCyton} from '../cyton/decoder.js';

import type { DeviceProfile } from '../../local/devices/profile-types.js';
import { text } from '../../local/devices/profile-helpers.js';

/** cyton-daisy transport endpoints,commands and decoder selection. */
export const profile:DeviceProfile={ id: 'cyton-daisy', serial: { baudRate: 115200, framing: 'cyton' }, commands: { start: text('b'), stop: text('s') }, createDecoder: () => stateless(p => decodeCyton(p, true)) };
