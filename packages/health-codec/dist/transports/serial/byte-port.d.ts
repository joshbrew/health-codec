export interface SerialBytePort {
    readonly ready: Promise<void>;
    readonly closed: boolean;
    read(): Promise<{
        readonly bytes: Uint8Array;
        readonly receivedTimeMs: number;
    }>;
    write(bytes: Uint8Array): Promise<void>;
    close(): Promise<{
        readonly forced: boolean;
    }>;
}
export interface SerialByteNativeOptions {
    readonly baudRate: number;
    readonly dataBits: 7 | 8;
    readonly stopBits: 1 | 2;
    readonly parity: 'none' | 'even' | 'odd';
    readonly flowControl: 'none' | 'hardware';
}
/** Explicit UART parameters; defaults remain8N1/no flow control. These configure the selected port, not device firmware/output modes. */
export interface SerialByteOptions extends Partial<Omit<SerialByteNativeOptions, 'baudRate'>> {
    readonly baudRate: number;
    readonly signal?: AbortSignal;
    readonly timeoutMs?: number;
    readonly closeTimeoutMs?: number;
    readonly clock?: () => number;
}
export interface SerialPortLike {
    readonly readable: ReadableStream<Uint8Array> | null;
    readonly writable: WritableStream<Uint8Array> | null;
    open(options: SerialByteNativeOptions): Promise<void>;
    close(): Promise<void>;
}
/** Already authorized Web Serial / RFCOMM port. Call requestPort in a user gesture; a worker can rediscover an explicitly matched authorized port.
 * Serial I/O/decoding can run in that worker without DOM or Node dependencies. This is not BLE GATT.
 */
export declare function openSerialBytePort(native: SerialPortLike, options: SerialByteOptions): SerialBytePort;
