/** Reviewed UART services;device-owned policy tables select them explicitly. */
export declare const pcOximetryNusGatt: Readonly<{
    service: "6e400001-b5a3-f393-e0a9-e50e24dcca9e";
    command: "6e400002-b5a3-f393-e0a9-e50e24dcca9e";
    response: "6e400003-b5a3-f393-e0a9-e50e24dcca9e";
    maxWriteBytes: 20;
    maxNotifyBytes: 65536;
}>;
export declare const pcOximetryFffGatt: Readonly<{
    service: "0000fff0-0000-1000-8000-00805f9b34fb";
    command: "0000fff2-0000-1000-8000-00805f9b34fb";
    response: "0000fff1-0000-1000-8000-00805f9b34fb";
    maxWriteBytes: 20;
    maxNotifyBytes: 65536;
}>;
/** AD5 and VTM20F share these UART UUIDs but have different explicitly selected wire formats. */
export declare const viatomFfeGatt: Readonly<{
    service: "0000ffe0-0000-1000-8000-00805f9b34fb";
    command: "0000fff2-0000-1000-8000-00805f9b34fb";
    response: "0000ffe4-0000-1000-8000-00805f9b34fb";
    maxWriteBytes: 20;
    maxNotifyBytes: 65536;
}>;
