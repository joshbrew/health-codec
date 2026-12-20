import { packet, stateless } from '../../local/devices/types.js';

import type { DeviceProfile } from '../../local/devices/profile-types.js';
import { nusBle } from '../../local/devices/profile-helpers.js';

/** espruino transport endpoints,commands and decoder selection. */
export const profile:DeviceProfile={ id: 'espruino', ble: nusBle('packet'), createDecoder: () => stateless(p => [{ ...packet(p, 'espruino-bytes'), kind: 'unknown' }]) };
