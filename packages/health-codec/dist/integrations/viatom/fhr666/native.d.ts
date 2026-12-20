import type { ViatomFhr666Options, ViatomFhr666Connection } from "./types.js";
export declare const viatomFhr666Gatt: Readonly<{
    service: "0000ae30-0000-1000-8000-00805f9b34fb";
    command: "0000ae01-0000-1000-8000-00805f9b34fb";
    response: "0000ae02-0000-1000-8000-00805f9b34fb";
    maxWriteBytes: 20;
    maxNotifyBytes: 65536;
}>;
export declare function snapshotFhr666(input: ViatomFhr666Options): ViatomFhr666Options;
/** Passive source SDK28 receiver. One bounded info/audio/opaque queue;no source query/control writer exists. */
export declare function createViatomFhr666(input: ViatomFhr666Options): ViatomFhr666Connection;
