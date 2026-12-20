import { type SourceIdentity } from '../core/index.js';
import type { ProcessedBlock, ProcessorOptions } from '../processing/processor.js';
import { type SerialPortInfo, type SerialOpenOptions, type SerialPortHandle } from '../transports/serial/options.js';
export type { SerialPortInfo, SerialOpenOptions, SerialPortHandle } from '../transports/serial/options.js';
export type { InterleavedSettings } from '../transports/serial/profile.js';
export interface SerialAccess {
    requestPort(options?: SerialRequestOptions): Promise<SerialPortHandle>;
}
/** Browser chooser options. Bluetooth Classic uses an already paired RFCOMM service; this is separate from BLE GATT. */
export interface SerialRequestOptions {
    filters?: SerialPortInfo[];
    allowedBluetoothServiceClassIds?: (string | number)[];
}
export interface SerialWorkerHandle extends EventTarget {
    postMessage(message: unknown): void;
    terminate(): void;
}
export interface SerialConnectionOptions {
    targetUserId: string;
    connectionId: string;
    deviceId: string;
    open: SerialOpenOptions;
    profile: string;
    settings: unknown;
    batchSamples?: number;
    maxInFlight?: number;
    maxReadBytes?: number;
    processing?: ProcessorOptions;
    onBlock(block: ProcessedBlock): void | Promise<void>;
    onError?(error: unknown): void;
    onDisconnect?(reason: string): void;
    signal?: AbortSignal;
    filters?: SerialPortInfo[];
    allowedBluetoothServiceClassIds?: (string | number)[];
    port?: SerialPortHandle;
    serial?: SerialAccess;
    workerUrl?: string | URL;
    /** Optional embedding/test factory. Default creates a dedicated module Worker. */
    workerFactory?(url: string | URL): SerialWorkerHandle;
    setupTimeoutMs?: number;
    shutdownTimeoutMs?: number;
}
export interface SerialConnection {
    readonly source: SourceIdentity;
    readonly closed: boolean;
    close(): Promise<void>;
}
export declare function supportsWebSerial(): boolean;
/** Call directly from a user gesture. Hardware opens only inside the dedicated acquisition worker. */
export declare function connectSerial(options: SerialConnectionOptions): Promise<SerialConnection>;
