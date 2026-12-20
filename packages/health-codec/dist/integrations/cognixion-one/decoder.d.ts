import type { CognixionPacket } from '../../local/devices/models.js';
import { type DecoderSettings, type DeviceBytes } from '../../local/devices/types.js';
export declare function decodeCognixion(input: DeviceBytes, settings?: DecoderSettings): CognixionPacket[];
