import type { Ads131m08Packet } from '../../local/devices/models.js';
import { type DecoderSettings, type DeviceBytes } from '../../local/devices/types.js';
export declare function decodeAds131m08(input: DeviceBytes, settings?: DecoderSettings): Ads131m08Packet[];
