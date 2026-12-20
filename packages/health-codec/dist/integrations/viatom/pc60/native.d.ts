import type { ViatomPc60Options, ViatomPc60Connection } from "./types.js";
/** Exact SDK model/GATT/INFO policies;not discovery aliases. */
export declare const viatomPc60Profiles: Readonly<{
    readonly "PC-60FW": Readonly<{
        gatt: Readonly<{
            service: "6e400001-b5a3-f393-e0a9-e50e24dcca9e";
            command: "6e400002-b5a3-f393-e0a9-e50e24dcca9e";
            response: "6e400003-b5a3-f393-e0a9-e50e24dcca9e";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
        info: "f0";
        serial: true;
    }>;
    readonly "PC-60NW-1": Readonly<{
        gatt: Readonly<{
            service: "6e400001-b5a3-f393-e0a9-e50e24dcca9e";
            command: "6e400002-b5a3-f393-e0a9-e50e24dcca9e";
            response: "6e400003-b5a3-f393-e0a9-e50e24dcca9e";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
        info: "f0";
        serial: true;
    }>;
    readonly "PC-60NW_SN": Readonly<{
        gatt: Readonly<{
            service: "0000fff0-0000-1000-8000-00805f9b34fb";
            command: "0000fff2-0000-1000-8000-00805f9b34fb";
            response: "0000fff1-0000-1000-8000-00805f9b34fb";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
        info: "0f";
        serial: false;
    }>;
    readonly "PC-60NW": Readonly<{
        gatt: Readonly<{
            service: "0000fff0-0000-1000-8000-00805f9b34fb";
            command: "0000fff2-0000-1000-8000-00805f9b34fb";
            response: "0000fff1-0000-1000-8000-00805f9b34fb";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
        info: "0f";
        serial: false;
    }>;
    readonly "PC-60NW_BLE": Readonly<{
        gatt: Readonly<{
            service: "0000fff0-0000-1000-8000-00805f9b34fb";
            command: "0000fff2-0000-1000-8000-00805f9b34fb";
            response: "0000fff1-0000-1000-8000-00805f9b34fb";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
        info: "0f";
        serial: false;
    }>;
    readonly "PC-60NW-WPS": Readonly<{
        gatt: Readonly<{
            service: "0000fff0-0000-1000-8000-00805f9b34fb";
            command: "0000fff2-0000-1000-8000-00805f9b34fb";
            response: "0000fff1-0000-1000-8000-00805f9b34fb";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
        info: "0f";
        serial: false;
    }>;
}>;
export declare const pc60Configuration: Readonly<{
    readonly profile: "pc60-sdk139";
    readonly family: "pc60";
    readonly profiles: Readonly<{
        readonly "PC-60FW": Readonly<{
            gatt: Readonly<{
                service: "6e400001-b5a3-f393-e0a9-e50e24dcca9e";
                command: "6e400002-b5a3-f393-e0a9-e50e24dcca9e";
                response: "6e400003-b5a3-f393-e0a9-e50e24dcca9e";
                maxWriteBytes: 20;
                maxNotifyBytes: 65536;
            }>;
            info: "f0";
            serial: true;
        }>;
        readonly "PC-60NW-1": Readonly<{
            gatt: Readonly<{
                service: "6e400001-b5a3-f393-e0a9-e50e24dcca9e";
                command: "6e400002-b5a3-f393-e0a9-e50e24dcca9e";
                response: "6e400003-b5a3-f393-e0a9-e50e24dcca9e";
                maxWriteBytes: 20;
                maxNotifyBytes: 65536;
            }>;
            info: "f0";
            serial: true;
        }>;
        readonly "PC-60NW_SN": Readonly<{
            gatt: Readonly<{
                service: "0000fff0-0000-1000-8000-00805f9b34fb";
                command: "0000fff2-0000-1000-8000-00805f9b34fb";
                response: "0000fff1-0000-1000-8000-00805f9b34fb";
                maxWriteBytes: 20;
                maxNotifyBytes: 65536;
            }>;
            info: "0f";
            serial: false;
        }>;
        readonly "PC-60NW": Readonly<{
            gatt: Readonly<{
                service: "0000fff0-0000-1000-8000-00805f9b34fb";
                command: "0000fff2-0000-1000-8000-00805f9b34fb";
                response: "0000fff1-0000-1000-8000-00805f9b34fb";
                maxWriteBytes: 20;
                maxNotifyBytes: 65536;
            }>;
            info: "0f";
            serial: false;
        }>;
        readonly "PC-60NW_BLE": Readonly<{
            gatt: Readonly<{
                service: "0000fff0-0000-1000-8000-00805f9b34fb";
                command: "0000fff2-0000-1000-8000-00805f9b34fb";
                response: "0000fff1-0000-1000-8000-00805f9b34fb";
                maxWriteBytes: 20;
                maxNotifyBytes: 65536;
            }>;
            info: "0f";
            serial: false;
        }>;
        readonly "PC-60NW-WPS": Readonly<{
            gatt: Readonly<{
                service: "0000fff0-0000-1000-8000-00805f9b34fb";
                command: "0000fff2-0000-1000-8000-00805f9b34fb";
                response: "0000fff1-0000-1000-8000-00805f9b34fb";
                maxWriteBytes: 20;
                maxNotifyBytes: 65536;
            }>;
            info: "0f";
            serial: false;
        }>;
    }>;
}>;
export declare function snapshotPc60(input: ViatomPc60Options): ViatomPc60Options;
/** Selected native setup and bounded live/command ownership. Optional streams/heartbeat are explicit. */
export declare function createViatomPc60(input: ViatomPc60Options): ViatomPc60Connection;
