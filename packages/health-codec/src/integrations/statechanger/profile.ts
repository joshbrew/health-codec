import { stateless } from '../../local/devices/types.js';
import {decodeText} from '../../local/devices/text.js';

import type { DeviceProfile } from '../../local/devices/profile-types.js';
import { nusBle, text } from '../../local/devices/profile-helpers.js';

/** statechanger transport endpoints,commands and decoder selection. */
export const profile:DeviceProfile={ id: 'statechanger', ble: nusBle('line'), serial: { baudRate: 115200, framing: 'line' }, commands: { startBle: text('t') }, createDecoder: () => stateless(p => decodeText(p, 'statechanger')) };
