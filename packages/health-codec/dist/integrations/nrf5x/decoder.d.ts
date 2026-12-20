import { type DecoderSettings, type DeviceBytes, type DevicePacket } from '../../local/devices/types.js';
export declare function decodeNrf5x(input: DeviceBytes, settings?: DecoderSettings): DevicePacket[];
