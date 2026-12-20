import type { DeviceProfile } from '../../local/devices/profile-types.js';

import { nrf } from '../nrf5x/profile-factory.js';
/** nrf5x-singleended transport endpoints,commands and decoder selection. */
export const profile:DeviceProfile=nrf('nrf5x-singleended', true);
