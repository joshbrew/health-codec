import type { ViatomAoj20aOptions, ViatomAoj20aConnection } from "./types.js";
export declare const viatomAoj20aGatt: Readonly<{
    service: "0000ffe0-0000-1000-8000-00805f9b34fb";
    command: "0000ffe2-0000-1000-8000-00805f9b34fb";
    response: "0000ffe1-0000-1000-8000-00805f9b34fb";
    maxWriteBytes: 20;
    maxNotifyBytes: 65536;
}>;
export declare function snapshotAoj20a(input: ViatomAoj20aOptions): ViatomAoj20aOptions;
/** Selected AOJ-20A readonly facade:INFO-only setup,passive live/errors,explicit temperature/history requests. Shared native ownership/lifetime, no SDK or automatic clock/deletion writes. */
export declare function createViatomAoj20a(input: ViatomAoj20aOptions): ViatomAoj20aConnection;
