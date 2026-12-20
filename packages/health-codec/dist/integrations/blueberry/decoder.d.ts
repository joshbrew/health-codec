import type { BlueberryPacket } from '../../local/devices/models.js';
import { type DeviceBytes } from '../../local/devices/types.js';
export declare function decodeBlueberry<S extends string = 'blueberry'>(input: DeviceBytes, stream?: S): BlueberryPacket<S>[];
