import { stateless } from '../../local/devices/types.js';
import {decodeCognixion} from './decoder.js';
import {decodeCyton} from '../cyton/decoder.js';

import type { DeviceProfile } from '../../local/devices/profile-types.js';

/** cognixion-one transport endpoints,commands and decoder selection. */
export const profile:DeviceProfile={ id: 'cognixion-one', ble: { streams: { data: { service: '82046698-6313-4bb1-9645-6ba28bf86df5', characteristic: '8204669a-6313-4bb1-9645-6ba28bf86df5', delivery: 'packet' } }, write: { service: '82e12914-9afa-4648-bd1b-8e2b3dc6daaf', characteristic: '82e12915-9afa-4648-bd1b-8e2b3dc6daaf' } }, reads: { controlResponse: { service: '82e12914-9afa-4648-bd1b-8e2b3dc6daaf', characteristic: '82e12916-9afa-4648-bd1b-8e2b3dc6daaf' } }, serial: { baudRate: 115200, framing: 'cyton' }, createDecoder: (stream, s) => stateless(p => stream === 'serial' ? decodeCyton(p) : decodeCognixion(p, s)) };
