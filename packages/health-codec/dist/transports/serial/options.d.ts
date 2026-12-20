import { type SourceIdentity } from '../../core/index.js';
import type { ProcessorOptions } from '../../processing/processor.js';
export interface SerialPortInfo {
    usbVendorId?: number;
    usbProductId?: number;
    bluetoothServiceClassId?: string;
}
export interface SerialOpenOptions {
    baudRate: number;
    bufferSize?: number;
    dataBits?: 7 | 8;
    stopBits?: 1 | 2;
    parity?: 'none' | 'even' | 'odd';
    flowControl?: 'none' | 'hardware';
}
export interface SerialPortHandle {
    getInfo(): SerialPortInfo;
    readonly readable: ReadableStream<Uint8Array> | null;
    open(options: SerialOpenOptions): Promise<void>;
    close(): Promise<void>;
}
export interface SerialWorkerConfig {
    source: SourceIdentity;
    selection: SerialPortInfo;
    open: SerialOpenOptions;
    profile: string;
    settings: unknown;
    batchSamples?: number;
    maxInFlight?: number;
    maxReadBytes?: number;
    processing?: ProcessorOptions;
}
export declare function validateSerialOptions(config: SerialWorkerConfig): void;
