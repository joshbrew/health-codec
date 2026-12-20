import { stateless } from '../../local/devices/types.js';
import {decodeMpu6050} from './decoder.js';

import type { DeviceProfile } from '../../local/devices/profile-types.js';

/** mpu6050 transport endpoints,commands and decoder selection. */
export const profile:DeviceProfile={ id: 'mpu6050', createDecoder: () => stateless(decodeMpu6050) };
