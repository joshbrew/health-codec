import type { LocalBufferOptions } from './local.js';
import type { DeviceReading } from '../local/devices/client.js';
export interface ProfileBleOptions extends LocalBufferOptions {
    /** Explicitly send only the profile's documented default start command after subscriptions. Default false; proprietary setup remains host-owned. */
    readonly startOnSetup?: boolean;
}
export declare function profilePacketBytes({ packet }: DeviceReading): number;
