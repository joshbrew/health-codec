import type { DeviceProfile } from '../../local/devices/profile-types.js';

import { blueberry } from '../blueberry/profile-factory.js';
/** blueberry2 transport endpoints,commands and decoder selection. */
export const profile:DeviceProfile=blueberry(true);
