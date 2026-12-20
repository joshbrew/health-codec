import type { Max3010xPacket } from '../../local/devices/models.js';
import { type DecoderSettings, type DeviceBytes } from '../../local/devices/types.js';
export declare function decodeMax3010x(input: DeviceBytes, settings?: DecoderSettings): Max3010xPacket[];
