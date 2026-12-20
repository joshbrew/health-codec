import type { DeviceProfile } from '../../local/devices/profile-types.js';

import { heg } from './profile-factory.js';
/** hegduino transport endpoints,commands and decoder selection. */
export const profile:DeviceProfile=heg('hegduino');
