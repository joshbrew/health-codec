import { type LocalRoute } from './callback.js';
import { type WithoutCallbacks } from './local-utils.js';
import { type ProfileBleOptions } from './local-profile.js';
import { type HealthMetric } from './types.js';
import type { DeviceReading } from '../local/devices/client.js';
import type { ProfileSerialReading } from '../local/devices/profile-models.js';
import { type DeviceSerialOptions } from '../local/devices/worker-client.js';
export type { ProfileBleOptions } from './local-profile.js';
export type ProfileSerialSetup = Omit<WithoutCallbacks<DeviceSerialOptions>, 'profile'>;
/** Vendor-profile serial worker. The explicit semantic labels select whole sample packets; events selects native logs/status/unknown packets.
 * Serial framing,decode state and ACK stay in the existing worker; no generic interleaved format is assumed. Start commands require opt-in.
 */
export declare function profileSerialDevice<const Id extends string, const Metrics extends readonly HealthMetric[]>(profileId: Id, metrics: Metrics, options?: ProfileBleOptions): import("./callback.js").CallbackDeviceDefinition<ProfileSerialSetup, {
    source: Readonly<import("../core/source.js").SourceIdentity>;
    readonly closed: boolean;
    write: (bytes: Uint8Array) => Promise<void>;
    start(): Promise<void>;
    stop(): Promise<void>;
    close: () => Promise<void>;
}, DeviceReading, { [K in Metrics[number]]: LocalRoute<{
    source: Readonly<import("../core/source.js").SourceIdentity>;
    readonly closed: boolean;
    write: (bytes: Uint8Array) => Promise<void>;
    start(): Promise<void>;
    stop(): Promise<void>;
    close: () => Promise<void>;
}, DeviceReading> & {
    select: (reading: DeviceReading) => ProfileSerialReading<Id, K> | undefined;
}; }>;
