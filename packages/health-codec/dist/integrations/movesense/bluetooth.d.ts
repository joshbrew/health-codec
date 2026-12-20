import type { DeviceBluetooth, DeviceHandle } from '../../transports/bluetooth/types.js';
import type { MovesenseLink } from './client.js';
export interface MovesenseBleOptions {
    readonly device?: DeviceHandle;
    readonly bluetooth?: DeviceBluetooth;
    readonly signal?: AbortSignal;
    /** ATT value limit (MTU-3), default20. Only raise using verified negotiated native MTU/platform evidence. */
    readonly maxWriteBytes?: number;
    readonly operationTimeoutMs?: number;
}
/** Fresh exclusively owned browser/Capacitor structural GATT connection. User gesture chooser unless device supplied. No scan loop, auto reconnect or runtime BLE dependency. */
export declare function openMovesenseBle(options: MovesenseBleOptions, onPacket: (bytes: Uint8Array) => void, onError: (error?: unknown) => void): Promise<MovesenseLink>;
