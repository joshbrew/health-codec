import type { DeviceProfile } from '../../local/devices/profile-types.js';

import { blueberry } from './profile-factory.js';
/** blueberry transport endpoints,commands and decoder selection. */
export const profile:DeviceProfile=blueberry(false);
