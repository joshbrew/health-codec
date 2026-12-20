export interface BangleTransport {
    readonly deviceId: string;
    readonly deviceName?: string;
    readonly kind: string;
    listen(data: (bytes: Uint8Array) => void, disconnected: (error?: unknown) => void): () => void;
    /** Must consume/copy a complete command before resolving; writes must preserve byte order. */
    write(bytes: Uint8Array): Promise<void>;
    /** This client owns the supplied transport and closes it on exit/failure. */
    close(): void | Promise<void>;
}
export interface BangleCharacteristic extends EventTarget {
    readonly value?: DataView;
    readonly properties?: {
        writeWithoutResponse?: boolean;
    };
    startNotifications(): Promise<unknown>;
    writeValueWithResponse?(value: Uint8Array): Promise<void>;
    writeValueWithoutResponse?(value: Uint8Array): Promise<void>;
}
export interface BangleGatt {
    readonly connected: boolean;
    connect(): Promise<BangleGatt>;
    disconnect(): void;
    getPrimaryService(uuid: string): Promise<{
        getCharacteristic(uuid: string): Promise<BangleCharacteristic>;
    }>;
}
export interface BangleDevice extends EventTarget {
    readonly id: string;
    readonly name?: string;
    readonly gatt?: BangleGatt;
}
export interface BangleBluetooth {
    requestDevice(options: {
        filters: {
            namePrefix: string;
        }[];
        optionalServices: string[];
    }): Promise<BangleDevice>;
}
export declare function openBangleBluetooth(options: {
    device?: BangleDevice;
    bluetooth?: BangleBluetooth;
    signal?: AbortSignal;
    timeoutMs: number;
}): Promise<BangleTransport>;
