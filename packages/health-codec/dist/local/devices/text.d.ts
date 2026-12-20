import { type DeviceBytes, type DevicePacket } from './types.js';
export declare function decodeText(input: DeviceBytes, kind: 'hegduino' | 'statechanger' | 'arduino-ads' | 'espruino'): DevicePacket[];
