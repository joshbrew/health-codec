import type { FreeEegPacket } from '../../local/devices/models.js';
import { type DeviceBytes } from '../../local/devices/types.js';
export declare function decodeFreeEeg<C extends 16 | 32 | 128>(input: DeviceBytes, channels: C): FreeEegPacket<C>[];
