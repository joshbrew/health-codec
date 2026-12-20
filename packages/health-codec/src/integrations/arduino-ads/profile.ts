import { stateless } from '../../local/devices/types.js';
import {decodeText} from '../../local/devices/text.js';

import type { DeviceProfile } from '../../local/devices/profile-types.js';

/** arduino-ads transport endpoints,commands and decoder selection. */
export const profile:DeviceProfile={ id: 'arduino-ads', serial: { baudRate: 115200, framing: 'line' }, createDecoder: () => stateless(p => decodeText(p, 'arduino-ads')) };
