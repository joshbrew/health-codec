/** Raw byte transports. Device/firmware codecs remain explicit and live in their integration folders. */
export type BytePortErrorCode = 'input' | 'busy' | 'closed' | 'aborted' | 'deadline' | 'capacity' | 'transport' | 'ownership';
export declare class BytePortError extends Error {
    readonly code: BytePortErrorCode;
    constructor(code: BytePortErrorCode);
}
export interface BytePacket {
    readonly transport: 'hid' | 'usb' | 'tcp';
    readonly bytes: Uint8Array;
    /** Host receipt time,never a device/acquisition clock. */ readonly receivedTimeMs: number;
    /** HID report identifier is separate from the report payload. */ readonly reportId?: number;
}
export interface BytePortOptions {
    readonly signal?: AbortSignal;
    readonly timeoutMs?: number;
    readonly closeTimeoutMs?: number;
    readonly maxPacketBytes?: number;
}
export interface ReadBytePort {
    readonly closed: boolean;
    readonly ready: Promise<void>;
    read(options?: {
        signal?: AbortSignal;
    }): Promise<BytePacket>;
    /** Bounded caller wait. forced=true means native cleanup has not acknowledged; the device remains quarantined. */
    close(): Promise<{
        forced: boolean;
    }>;
}
export interface HidDeviceLike {
    readonly opened: boolean;
    open(): Promise<void>;
    close(): Promise<void>;
    sendReport(reportId: number, data: Uint8Array<ArrayBuffer>): Promise<void>;
    sendFeatureReport?(reportId: number, data: Uint8Array<ArrayBuffer>): Promise<void>;
    receiveFeatureReport?(reportId: number): Promise<DataView>;
    addEventListener(type: string, listener: EventListener): void;
    removeEventListener(type: string, listener: EventListener): void;
}
export interface HidPortOptions extends BytePortOptions {
    readonly maxQueuedReports?: number;
    readonly maxQueuedBytes?: number; /** null waits for native events until cancellation/close;open/write deadlines still apply. */
    readonly readTimeoutMs?: number | null; /** Fault observer;never called for a normal close. */
    readonly onError?: (error: BytePortError) => void;
}
export interface HidBytePort extends ReadBytePort {
    readonly error?: BytePortError;
    write(bytes: Uint8Array, options: {
        reportId: number;
        signal?: AbortSignal;
    }): Promise<void>;
    writeFeature(bytes: Uint8Array, options: {
        reportId: number;
        signal?: AbortSignal;
    }): Promise<void>;
    /** Exact owned native feature-report bytes,including any native report prefix. No stripping or sensor interpretation. */
    readFeature(reportId: number, options?: {
        signal?: AbortSignal;
    }): Promise<Uint8Array>;
}
export interface UsbDeviceLike {
    readonly opened: boolean;
    readonly configuration: {
        readonly configurationValue: number;
    } | null;
    open(): Promise<void>;
    close(): Promise<void>;
    selectConfiguration(value: number): Promise<void>;
    claimInterface(interfaceNumber: number): Promise<void>;
    selectAlternateInterface(interfaceNumber: number, alternate: number): Promise<void>;
    transferIn(endpoint: number, length: number): Promise<{
        readonly status: 'ok' | 'stall' | 'babble';
        readonly data?: DataView | null;
    }>;
    transferOut(endpoint: number, data: Uint8Array<ArrayBuffer>): Promise<{
        readonly status: 'ok' | 'stall' | 'babble';
        readonly bytesWritten: number;
    }>;
}
export interface UsbPortOptions extends BytePortOptions {
    readonly configurationValue?: number;
    readonly interfaceNumber: number;
    readonly alternateSetting?: number;
    readonly inputEndpoint: number;
    readonly outputEndpoint?: number;
    readonly readLength: number;
}
export interface UsbBytePort extends ReadBytePort {
    write(bytes: Uint8Array, options?: {
        signal?: AbortSignal;
    }): Promise<void>;
}
/** Open an explicitly granted HIDDevice. No chooser or report subscription runs on import/construction elsewhere. HID cannot pause a physical sender: overflowing its bounded ring closes visibly. */
export declare function openHidPort(device: HidDeviceLike, options?: HidPortOptions): HidBytePort;
/** Open an explicitly granted USBDevice with explicit configuration/interface/endpoints. Bulk/interrupt IN transfers are demand-driven; no timer,prefetch or protocol negotiation is invented. */
export declare function openUsbPort(device: UsbDeviceLike, options: UsbPortOptions): UsbBytePort;
