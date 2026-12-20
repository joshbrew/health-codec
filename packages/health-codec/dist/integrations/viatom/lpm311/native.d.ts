import type { ViatomLpm311Options, ViatomLpm311Connection } from "./types.js";
export declare const viatomLpm311Gatt: Readonly<{
    service: "0000ffe0-0000-1000-8000-00805f9b34fb";
    command: "0000ffe1-0000-1000-8000-00805f9b34fb";
    response: "0000ffe1-0000-1000-8000-00805f9b34fb";
    maxWriteBytes: 20;
    maxNotifyBytes: 65536;
}>;
export declare function snapshotLpm311(input: ViatomLpm311Options): ViatomLpm311Options;
/** Native lipids/reported-vs-SDK calculations,one owned FIFO and explicit no-ACK source data request. */
export declare function createViatomLpm311(input: ViatomLpm311Options): ViatomLpm311Connection;
