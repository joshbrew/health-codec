import { stateless } from '../../local/devices/types.js';
import {decodeAds131m08} from './decoder.js';

import type { DeviceProfile } from '../../local/devices/profile-types.js';

/** ads131m08 transport endpoints,commands and decoder selection. */
export const profile:DeviceProfile={ id: 'ads131m08', createDecoder: (_, s) => stateless(p => decodeAds131m08(p, s)) };
