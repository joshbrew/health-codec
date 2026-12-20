import { stateless } from '../../local/devices/types.js';

import {createMuseControlDecoder, decodeMuse, encodeMuseCommand, type MuseStream} from './decoder.js';

import type { DeviceProfile } from '../../local/devices/profile-types.js';

import { museUuid } from './profile-factory.js';
import { museService } from './profile-factory.js';
/** muse transport endpoints,commands and decoder selection. */
export const profile:DeviceProfile={ id: 'muse', ble: { namePrefix: 'Muse', streams: Object.fromEntries([
    ...Array.from({ length: 5 }, (_, i) => [`eeg${i}`, i + 3] as const), ...Array.from({ length: 3 }, (_, i) => [`ppg${i}`, i + 15] as const), ['gyroscope', 9] as const, ['accelerometer', 10] as const, ['telemetry', 11] as const, ['control', 1] as const
  ].map(([key, n]) => [key, { service: museService, characteristic: museUuid(n), delivery: 'packet' as const }])), write: { service: museService, characteristic: museUuid(1) } }, commands: { start: encodeMuseCommand('d'), stop: encodeMuseCommand('h') }, createDecoder: stream => stream === 'control' ? createMuseControlDecoder() : stateless(p => decodeMuse(p, stream as MuseStream)) };
