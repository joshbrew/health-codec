import { stateless } from '../../local/devices/types.js';
import {decodeText} from '../../local/devices/text.js';

import { nusBle, text } from '../../local/devices/profile-helpers.js';

import type { DeviceProfile } from '../../local/devices/profile-types.js';
export function heg(id: string): DeviceProfile { return { id, ble: nusBle('line'), reads: { deviceId: { service: '6e400004-b5a3-f393-e0a9-e50e24dcca9e', characteristic: '6e400005-b5a3-f393-e0a9-e50e24dcca9e' }, hardwareVersion: { service: '6e400004-b5a3-f393-e0a9-e50e24dcca9e', characteristic: '6e400007-b5a3-f393-e0a9-e50e24dcca9e' } }, serial: { baudRate: 115200, framing: 'line' }, commands: { start: text('t\n'), startBle: text('t') }, createDecoder: () => stateless(p => decodeText(p, 'hegduino')) }; }
