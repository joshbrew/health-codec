import type { DecoderSettings, DevicePacket } from './types.js';
import type { DeviceReading } from './client.js';
import type { ProfilePacket } from './profile-models.js';
import type { DeviceSerialPort } from './worker-runtime.js';
import type { SerialRequestOptions } from '../serial.js';
export interface DeviceWorkerHandle {
    postMessage(message: unknown, transfer?: Transferable[]): void;
    addEventListener(type: string, listener: EventListener): void;
    removeEventListener(type: string, listener: EventListener): void;
    terminate(): void;
}
export interface DeviceDecodeWorkerOptions {
    profile: string;
    streams: string[];
    settings?: DecoderSettings;
    environment?: 'bmp280' | 'bme280';
    workerFactory?(): DeviceWorkerHandle;
    maxInFlight?: number;
    timeoutMs?: number;
    onError?(error: unknown): void;
}
/** Transferable packets and fixed in-flight bounds. One persistent decoder state per configured stream. */
export declare function createDeviceDecodeWorker<const Id extends string>(options: Omit<DeviceDecodeWorkerOptions, 'profile'> & {
    profile: Id;
}): Promise<{
    readonly closed: boolean;
    decode<Stream extends string>(stream: Stream, input: Uint8Array): Promise<ProfilePacket<Id, Stream>[]>;
    /** Used by connectDeviceSerial; serial reads stay in this worker. */
    openSerial(info: {
        usbVendorId?: number;
        usbProductId?: number;
        bluetoothServiceClassId?: string;
        baudRate?: number;
    }, listener: NonNullable<((message: {
        type: string;
        packets: DevicePacket[];
        receivedTimeMs?: number;
    }) => void) | undefined>): Promise<void>;
    acknowledge(): void;
    write(input: Uint8Array): Promise<void>;
    close(): Promise<void>;
}>;
export interface DeviceSerialOptions extends Omit<DeviceDecodeWorkerOptions, 'streams'> {
    targetUserId: string;
    connectionId: string;
    serial?: {
        requestPort(options?: SerialRequestOptions): Promise<DeviceSerialPort>;
    };
    request?: SerialRequestOptions;
    port?: DeviceSerialPort;
    baudRate?: number;
    signal?: AbortSignal;
    onReading(reading: DeviceReading): void | Promise<void>;
    onDisconnect?(reason: 'requested' | 'aborted' | 'end' | 'error'): void;
}
/** Call directly from a gesture for requestPort. Worker owns serial reads, writes and decoding. */
export declare function connectDeviceSerial(options: DeviceSerialOptions): Promise<{
    source: Readonly<import("../../core/source.js").SourceIdentity>;
    readonly closed: boolean;
    write: (bytes: Uint8Array) => Promise<void>;
    start(): Promise<void>;
    stop(): Promise<void>;
    close: () => Promise<void>;
}>;
