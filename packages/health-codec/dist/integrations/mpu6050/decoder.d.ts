import type { Mpu6050Packet } from '../../local/devices/models.js';
import { type DeviceBytes } from '../../local/devices/types.js';
export declare function decodeMpu6050(input: DeviceBytes): Mpu6050Packet[];
