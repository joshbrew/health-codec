import type { CytonPacket } from '../../local/devices/models.js';
import { type DeviceBytes, type DevicePacket } from '../../local/devices/types.js';
export declare function decodeCyton(input: DeviceBytes, daisy?: boolean): CytonPacket[];
/** Pair adjacent odd board / even Daisy banks; never interpolate or imply simultaneous sampling. */
export declare function createDaisyPairer(): {
    reset(): void;
    push(p: DevicePacket): DevicePacket | undefined;
};
