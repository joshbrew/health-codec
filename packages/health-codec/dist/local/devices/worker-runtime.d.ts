import type { DecoderSettings } from './types.js';
export interface DeviceSerialPort {
    getInfo(): {
        usbVendorId?: number;
        usbProductId?: number;
        bluetoothServiceClassId?: string;
    };
    open(options: {
        baudRate: number;
        bufferSize?: number;
    }): Promise<void>;
    close(): Promise<void>;
    readonly readable: ReadableStream<Uint8Array> | null;
    readonly writable: WritableStream<Uint8Array> | null;
}
export interface DeviceWorkerEnvironment {
    post(message: unknown, transfer?: Transferable[]): void;
    getPorts?(): Promise<DeviceSerialPort[]>;
}
export type DeviceWorkerRequest = {
    type: 'init';
    id: number;
    profile: string;
    streams: string[];
    settings?: DecoderSettings;
    environment?: 'bmp280' | 'bme280';
} | {
    type: 'decode';
    id: number;
    stream: string;
    bytes: Uint8Array;
} | {
    type: 'serial-open';
    id: number;
    usbVendorId?: number;
    usbProductId?: number;
    bluetoothServiceClassId?: string;
    baudRate?: number;
} | {
    type: 'write';
    id: number;
    bytes: Uint8Array;
} | {
    type: 'ack';
} | {
    type: 'close';
    id: number;
};
/** Portable worker logic; the browser entry only binds messages and Web Serial. */
export declare function createDeviceWorkerRuntime(environment: DeviceWorkerEnvironment): {
    handle(message: DeviceWorkerRequest): Promise<void>;
};
export declare function startDeviceWorker(): void;
