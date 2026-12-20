import { type DecoderSettings, type DeviceDecoder } from '../../local/devices/types.js';
/** Firmware revisions use incompatible packing; callers must declare the observed firmware family. */
export declare function createGanglionDecoder(settings: DecoderSettings): DeviceDecoder;
