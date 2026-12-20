import { type LocalRoute } from './callback.js';
import { type WithoutCallbacks } from './local-utils.js';
import { type ProfileBleOptions } from './local-profile.js';
import type { HealthMetric } from './types.js';
import { type DeviceBleOptions, type DeviceReading } from '../local/devices/client.js';
import type { ProfilePacket, ProfileReading } from '../local/devices/profile-models.js';
export type { ProfileBleOptions } from './local-profile.js';
export type ProfileBleSetup<Id extends string = string> = Omit<WithoutCallbacks<DeviceBleOptions>, 'profile' | 'decode'> & {
    /** Optional worker/custom decoder must preserve this profile's native packet contract. Use a dynamic string profile ID for arbitrary firmware outputs. */
    decode?<Stream extends string>(stream: Stream, value: Uint8Array): Promise<ProfilePacket<Id, Stream>[]>;
};
/** Existing profile acquisition, with explicit stream-to-metric mapping and unchanged DeviceReading/packet/raw bytes.
 * Whole packets are retained; semantic labels do not imply calibration or channel subsets. No speculative start command is sent.
 */
export declare function profileBleDevice<const Id extends string, const Mapping extends Partial<Record<HealthMetric, readonly string[]>>>(profileId: Id, mapping: Mapping, options?: ProfileBleOptions): import("./callback.js").CallbackDeviceDefinition<ProfileBleSetup<Id>, {
    source: Readonly<import("../core/source.js").SourceIdentity>;
    profileId: string;
    deviceName: string | undefined;
    readonly closed: boolean;
    write: (value: Uint8Array) => Promise<void>;
    read(serviceUuid: string, characteristicUuid: string): Promise<Uint8Array<ArrayBuffer>>;
    start(): Promise<void>;
    stop(): Promise<void>;
    close: () => Promise<void>;
}, DeviceReading, { [K in keyof Mapping]: LocalRoute<{
    source: Readonly<import("../core/source.js").SourceIdentity>;
    profileId: string;
    deviceName: string | undefined;
    readonly closed: boolean;
    write: (value: Uint8Array) => Promise<void>;
    read(serviceUuid: string, characteristicUuid: string): Promise<Uint8Array<ArrayBuffer>>;
    start(): Promise<void>;
    stop(): Promise<void>;
    close: () => Promise<void>;
}, DeviceReading> & {
    select: (reading: DeviceReading) => ProfileReading<Id, Mapping[K] extends readonly (infer S extends string)[] ? S : string> | undefined;
}; }>;
