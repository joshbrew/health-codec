import type { EnvironmentPacket } from '../../local/devices/models.js';
import { type DecoderSettings, type DeviceBytes } from '../../local/devices/types.js';
export declare function decodeEnvironment(input: DeviceBytes, settings?: DecoderSettings): EnvironmentPacket[];
