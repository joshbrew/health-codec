import type { DeviceProfile } from '../../local/devices/profile-types.js';

import { nrf } from './profile-factory.js';
/** nrf5x transport endpoints,commands and decoder selection. */
export const profile:DeviceProfile=nrf('nrf5x');
