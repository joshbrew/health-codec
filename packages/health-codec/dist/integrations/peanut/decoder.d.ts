import { type DeviceBytes, type DevicePacket } from '../../local/devices/types.js';
export { peanutFields } from './fields.js';
/** Peanut's custom protocol-3 uses code + fixed-width value, NOT ThinkGear TLV lengths. */
export declare function decodePeanut(input: DeviceBytes): DevicePacket[];
