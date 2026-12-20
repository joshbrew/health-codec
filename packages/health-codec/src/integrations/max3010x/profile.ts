import { stateless } from '../../local/devices/types.js';
import {decodeMax3010x} from './decoder.js';

import type { DeviceProfile } from '../../local/devices/profile-types.js';

/** max3010x transport endpoints,commands and decoder selection. */
export const profile:DeviceProfile={ id: 'max3010x', createDecoder: (_, s) => stateless(p => decodeMax3010x(p, s)) };
