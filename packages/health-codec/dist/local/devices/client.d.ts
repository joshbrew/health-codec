import { type SourceIdentity } from '../../core/index.js';
import { type DeviceProfile } from './profiles.js';
import type { DecoderSettings, DevicePacket } from './types.js';
import type { DeviceBluetooth, DeviceHandle } from '../../transports/bluetooth/types.js';
export type { DeviceBluetooth, DeviceCharacteristic, DeviceGatt, DeviceHandle } from '../../transports/bluetooth/types.js';
export interface DeviceReading {
    source: Readonly<SourceIdentity>;
    profileId: string;
    stream: string;
    sequence: number;
    receivedTimeMs: number;
    packet: DevicePacket;
}
export interface DeviceBleOptions {
    profile: string | DeviceProfile;
    /** Required subset: unsupported/absent optional characteristics are never probed silently. */
    streams: readonly string[];
    settings?: DecoderSettings;
    targetUserId: string;
    connectionId: string;
    device?: DeviceHandle;
    bluetooth?: DeviceBluetooth;
    transport?: string;
    signal?: AbortSignal;
    clock?: () => number;
    operationTimeoutMs?: number;
    maxPendingReadings?: number;
    onReading(reading: DeviceReading): void | Promise<void>;
    onError?(error: unknown): void;
    onDisconnect?(reason: 'requested' | 'aborted' | 'device' | 'error'): void;
    /** Optional worker-backed decoding. Awaited sequentially; must reject when its bounded queue is full. */
    decode?(stream: string, value: Uint8Array): Promise<DevicePacket[]>;
}
/** Connects passively. Call start(), write(), or Muse preset commands explicitly after attaching consumers. */
export declare function connectDeviceBle(options: DeviceBleOptions): Promise<{
    source: Readonly<SourceIdentity>;
    profileId: string;
    deviceName: string | undefined;
    readonly closed: boolean;
    write: (value: Uint8Array) => Promise<void>;
    /** Explicit identity, firmware or proprietary status read; no speculative reads during setup. */
    read(serviceUuid: string, characteristicUuid: string): Promise<Uint8Array<ArrayBuffer>>;
    start(): Promise<void>;
    stop(): Promise<void>;
    close: () => Promise<void>;
}>;
