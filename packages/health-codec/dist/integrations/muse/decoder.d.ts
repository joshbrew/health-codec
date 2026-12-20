import type { MusePacket } from '../../local/devices/models.js';
import { type DeviceBytes, type DeviceDecoder } from '../../local/devices/types.js';
export type MuseStream = 'eeg0' | 'eeg1' | 'eeg2' | 'eeg3' | 'eeg4' | 'ppg0' | 'ppg1' | 'ppg2' | 'accelerometer' | 'gyroscope' | 'telemetry' | 'control';
export declare function decodeMuse<S extends MuseStream>(input: DeviceBytes, stream: S): MusePacket<S>[];
export declare function encodeMuseCommand(command: string): Uint8Array;
/** Bounded JSON reassembly for Muse control fragments; braces inside strings are ordinary text. */
export declare function createMuseControlDecoder(): DeviceDecoder;
