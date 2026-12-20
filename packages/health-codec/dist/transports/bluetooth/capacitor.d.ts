import type { DeviceHandle } from './types.js';
/** Native boundary: inject @capacitor-community/bluetooth-le's BleClient, never the raw plugin. */
export interface CapacitorBleClient {
    initialize(options?: {
        androidNeverForLocation?: boolean;
    }): Promise<void>;
    isEnabled(): Promise<boolean>;
    requestDevice(options?: {
        services?: string[];
        optionalServices?: string[];
        name?: string;
        namePrefix?: string;
    }): Promise<{
        deviceId: string;
        name?: string;
    }>;
    connect(id: string, disconnected?: (id: string) => void): Promise<void>;
    disconnect(id: string): Promise<void>;
    read(id: string, service: string, characteristic: string): Promise<DataView>;
    write(id: string, service: string, characteristic: string, value: DataView): Promise<void>;
    writeWithoutResponse(id: string, service: string, characteristic: string, value: DataView): Promise<void>;
    startNotifications(id: string, service: string, characteristic: string, callback: (value: DataView) => void): Promise<void>;
    stopNotifications(id: string, service: string, characteristic: string): Promise<void>;
    getMtu?(id: string): Promise<number>;
    getServices?(id: string): Promise<{
        uuid: string;
        characteristics: {
            uuid: string;
            properties: {
                write?: boolean;
                writeWithoutResponse?: boolean;
            };
        }[];
    }[]>;
}
export interface BleChooserOptions {
    filters: {
        services?: string[];
        name?: string;
        namePrefix?: string;
    }[];
    optionalServices?: string[];
}
export interface CapacitorBluetoothOptions {
    operationTimeoutMs?: number;
    maxPendingOperations?: number;
    maxNotificationBytes?: number;
    onError?(error: unknown): void;
}
export interface CapacitorBluetooth {
    readonly transport: 'capacitor-ble';
    initialize(settings?: {
        androidNeverForLocation?: boolean;
    }): Promise<void>;
    isEnabled(): Promise<boolean>;
    requestDevice(options: BleChooserOptions): Promise<DeviceHandle>;
    /** Negotiated native MTU; exposed separately so callers explicitly choose UART fragment size. */
    getMtu(deviceId: string): Promise<number>;
    close(): Promise<void>;
}
export declare function normalizeBleUuid(input: string): string;
/** Structural GATT adapter shared by HR, standard BLE, Polar, Bangle and device profiles.
 * Construction does not request permissions. Explicitly await initialize() before selecting a device.
 * Each device has one owner, a bounded operation queue, and fail-closed native timeouts.
 */
export declare function createCapacitorBluetooth(client: CapacitorBleClient, options?: CapacitorBluetoothOptions): CapacitorBluetooth;
