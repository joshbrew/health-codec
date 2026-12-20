import { type SourceIdentity } from '../../core/index.js';
import type { StandardBleProfile, StandardBleValue, StandardBleFeatures } from './profiles.js';
import type { RecordAccessQuery, RecordAccessResponse } from './records.js';
/** Structural Web Bluetooth surface; an explicit native bridge can implement the same operations. */
export interface StandardBleCharacteristic extends EventTarget {
    readonly value?: DataView;
    readValue(): Promise<DataView>;
    startNotifications(): Promise<unknown>;
    stopNotifications(): Promise<unknown>;
    writeValueWithResponse?(value: Uint8Array): Promise<void>;
}
export interface StandardBleService {
    getCharacteristic(uuid: string): Promise<StandardBleCharacteristic>;
}
export interface StandardBleGatt {
    readonly connected: boolean;
    connect(): Promise<StandardBleGatt>;
    getPrimaryService(uuid: string): Promise<StandardBleService>;
    disconnect(): void;
}
export interface StandardBleDevice extends EventTarget {
    readonly id: string;
    readonly name?: string;
    readonly gatt?: StandardBleGatt;
}
export interface StandardBleBluetooth {
    requestDevice(options: {
        filters: {
            services: string[];
        }[];
    }): Promise<StandardBleDevice>;
}
export interface StandardBleReading {
    readonly source: Readonly<SourceIdentity>;
    readonly profileId: string;
    readonly characteristic: string;
    /** Per-profile notification sequence, including malformed packets (reported separately). */
    readonly sequence: number;
    readonly measurement: StandardBleValue;
}
export type StandardBleCloseReason = 'requested' | 'aborted' | 'device' | 'error';
export interface StandardBleOptions {
    profiles: readonly StandardBleProfile[];
    targetUserId: string;
    connectionId: string;
    transport?: string;
    device?: StandardBleDevice;
    bluetooth?: StandardBleBluetooth;
    signal?: AbortSignal;
    clock?: () => number;
    operationTimeoutMs?: number;
    shutdownTimeoutMs?: number;
    /** Plus at most one async callback in flight. Overflow closes acquisition visibly. */
    maxPendingReadings?: number;
    onMeasurement(reading: StandardBleReading): void | Promise<void>;
    onError?(error: unknown): void;
    onDisconnect?(reason: StandardBleCloseReason): void;
}
export interface StandardBleConnection {
    readonly source: Readonly<SourceIdentity>;
    readonly deviceName?: string;
    readonly closed: boolean;
    /** Mandatory feature reads, once per service/feature; per requested profile for convenient lookup. */
    readonly features: Readonly<Record<string, StandardBleFeatures>>;
    /** Explicit same-service status/identity read, owned bytes. Does not probe attributes automatically. */
    readAttribute(profileId: string, characteristicUuid: string): Promise<Uint8Array>;
    /** Authenticated read-only RACP query. Concurrent record queries are rejected; responses retain native status/count. Delivery callbacks may still be queued when it resolves. */
    requestRecords(profileId: string, query: RecordAccessQuery): Promise<RecordAccessResponse>;
    close(): Promise<void>;
}
/** Call from a gesture for the chooser. One owned GATT connection; explicit required profiles only. */
export declare function connectStandardBle(options: StandardBleOptions): Promise<StandardBleConnection>;
