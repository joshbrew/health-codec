import { type HeartRateMeasurement } from './heart-rate.js';
export interface HeartRateCharacteristic extends EventTarget {
    readonly value?: DataView;
    startNotifications(): Promise<unknown>;
    stopNotifications(): Promise<unknown>;
}
export interface HeartRateGatt {
    readonly connected: boolean;
    connect(): Promise<HeartRateGatt>;
    getPrimaryService(uuid: string): Promise<{
        getCharacteristic(uuid: string): Promise<HeartRateCharacteristic>;
    }>;
    disconnect(): void;
}
export interface HeartRateDevice extends EventTarget {
    readonly id: string;
    readonly name?: string;
    readonly gatt?: HeartRateGatt;
}
export interface HeartRateBluetooth {
    requestDevice(options: {
        filters: {
            services: string[];
        }[];
    }): Promise<HeartRateDevice>;
}
export interface LocalReadingSource {
    readonly transport: string;
    readonly service: 'heart_rate';
    readonly deviceId: string;
    readonly connectionId: string;
    readonly targetUserId: string;
}
export type HeartRateReading = HeartRateMeasurement & {
    source: LocalReadingSource;
};
export type DisconnectReason = 'requested' | 'aborted' | 'device';
export interface HeartRateConnectionOptions {
    /** Required routing metadata; the host must authorize access to this participant. */
    targetUserId: string;
    connectionId: string;
    onMeasurement(reading: HeartRateReading): void;
    onError?(error: unknown): void;
    onDisconnect?(reason: DisconnectReason): void;
    signal?: AbortSignal;
    /** Already-authorized device, or an injected/native implementation for tests. */
    device?: HeartRateDevice;
    bluetooth?: HeartRateBluetooth;
    /** Injected native transport label; default web-bluetooth. */
    transport?: string;
    /** Unix-ms receipt clock, injectable for deterministic acquisition tests. */
    clock?: () => number;
    /** Bound notification shutdown so a stalled browser operation cannot hold GATT open. */
    shutdownTimeoutMs?: number;
}
export interface HeartRateConnection {
    readonly source: LocalReadingSource;
    readonly deviceName?: string;
    readonly closed: boolean;
    close(): Promise<void>;
}
export declare function supportsWebBluetooth(): boolean;
/** Call directly from a user gesture when the browser's device chooser is needed. */
export declare function connectHeartRate(options: HeartRateConnectionOptions): Promise<HeartRateConnection>;
