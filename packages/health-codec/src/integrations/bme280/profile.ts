import { stateless } from '../../local/devices/types.js';
import {decodeEnvironment} from './decoder.js';

import type { DeviceProfile } from '../../local/devices/profile-types.js';

/** bme280 transport endpoints,commands and decoder selection. */
export const profile:DeviceProfile={ id: 'bme280', createDecoder: (_, s) => stateless(p => decodeEnvironment(p, s)) };
