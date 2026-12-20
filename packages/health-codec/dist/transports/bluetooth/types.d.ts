/** Structural GATT interfaces shared by browser and injected native transports. */
export interface DeviceCharacteristic extends EventTarget {
    value?: DataView;
    readonly properties?: {
        writeWithoutResponse?: boolean;
    };
    startNotifications(): Promise<unknown>;
    stopNotifications(): Promise<unknown>;
    readValue(): Promise<DataView>;
    writeValueWithResponse(value: Uint8Array): Promise<void>;
    writeValueWithoutResponse?(value: Uint8Array): Promise<void>;
}
export interface DeviceGatt {
    readonly connected: boolean;
    connect(): Promise<DeviceGatt>;
    disconnect(): void;
    getPrimaryService(uuid: string): Promise<{
        getCharacteristic(uuid: string): Promise<DeviceCharacteristic>;
    }>;
}
export interface DeviceHandle extends EventTarget {
    readonly id: string;
    readonly name?: string;
    readonly transport?: string;
    readonly gatt?: DeviceGatt;
}
export interface DeviceBluetooth {
    readonly transport?: string;
    requestDevice(options: {
        filters: {
            namePrefix?: string;
            services?: string[];
        }[];
        optionalServices?: string[];
    }): Promise<DeviceHandle>;
}
