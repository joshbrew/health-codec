import type { DeviceProfile } from '../../local/devices/profile-types.js';

import { heg } from '../hegduino/profile-factory.js';
/** hegduino-v1 transport endpoints,commands and decoder selection. */
export const profile:DeviceProfile=heg('hegduino-v1');
