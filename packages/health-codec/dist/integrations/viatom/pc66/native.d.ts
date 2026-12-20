import type { ViatomPc66Options, ViatomPc66Connection } from "./types.js";
/** Exact SDK model/GATT/INFO policies;not discovery aliases. */
export declare const viatomPc66Profiles: Readonly<{
    readonly "PC-66B": Readonly<{
        gatt: Readonly<{
            service: "0000fff0-0000-1000-8000-00805f9b34fb";
            command: "0000fff2-0000-1000-8000-00805f9b34fb";
            response: "0000fff1-0000-1000-8000-00805f9b34fb";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
        info: "f0";
        serial: true;
    }>;
    readonly "PC66B-VE": Readonly<{
        gatt: Readonly<{
            service: "0000fff0-0000-1000-8000-00805f9b34fb";
            command: "0000fff2-0000-1000-8000-00805f9b34fb";
            response: "0000fff1-0000-1000-8000-00805f9b34fb";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
        info: "f0";
        serial: true;
    }>;
}>;
export declare const pc66Configuration: Readonly<{
    readonly profile: "pc66-sdk139";
    readonly family: "pc66";
    readonly profiles: Readonly<{
        readonly "PC-66B": Readonly<{
            gatt: Readonly<{
                service: "0000fff0-0000-1000-8000-00805f9b34fb";
                command: "0000fff2-0000-1000-8000-00805f9b34fb";
                response: "0000fff1-0000-1000-8000-00805f9b34fb";
                maxWriteBytes: 20;
                maxNotifyBytes: 65536;
            }>;
            info: "f0";
            serial: true;
        }>;
        readonly "PC66B-VE": Readonly<{
            gatt: Readonly<{
                service: "0000fff0-0000-1000-8000-00805f9b34fb";
                command: "0000fff2-0000-1000-8000-00805f9b34fb";
                response: "0000fff1-0000-1000-8000-00805f9b34fb";
                maxWriteBytes: 20;
                maxNotifyBytes: 65536;
            }>;
            info: "f0";
            serial: true;
        }>;
    }>;
}>;
export declare function snapshotPc66(input: ViatomPc66Options): ViatomPc66Options;
/** Selected native setup and bounded live/command ownership. Optional streams/heartbeat are explicit. */
export declare function createViatomPc66(input: ViatomPc66Options): ViatomPc66Connection;
