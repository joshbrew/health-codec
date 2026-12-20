import type { DeviceProfile } from '../../local/devices/profile-types.js';

import { free } from '../freeeeg/profile-factory.js';
/** freeeeg16 transport endpoints,commands and decoder selection. */
export const profile:DeviceProfile=free(16);
