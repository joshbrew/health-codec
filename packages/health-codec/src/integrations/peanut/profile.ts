import { stateless } from '../../local/devices/types.js';

import { decodePeanut } from './decoder.js';
import type { DeviceProfile } from '../../local/devices/profile-types.js';
import { text } from '../../local/devices/profile-helpers.js';

/** peanut transport endpoints,commands and decoder selection. */
export const profile:DeviceProfile={ id: 'peanut', serial: { baudRate: 38400, framing: 'peanut-code3' }, commands: { start: text('protocol 3\n') }, createDecoder: () => stateless(decodePeanut) };
