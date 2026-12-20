/** Exact SDK1.3.9 registry/public-helper selections using doab.dofc/dofb BLE.
 * Names are explicit selections,not discovery aliases or proof of physical sensor availability.
 * DUAL-SPP selects only this reviewed BLE branch;Classic SPP is not implemented here.
 */
export declare const viatomPc300Profiles: Readonly<{
    readonly PC_300SNT: Readonly<{
        sdkModelId: 55;
        gatt: Readonly<{
            service: "0000fff0-0000-1000-8000-00805f9b34fb";
            command: "0000fff2-0000-1000-8000-00805f9b34fb";
            response: "0000fff1-0000-1000-8000-00805f9b34fb";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    readonly "PC_300SNT-BLE": Readonly<{
        sdkModelId: 94;
        gatt: Readonly<{
            service: "0000fff0-0000-1000-8000-00805f9b34fb";
            command: "0000fff2-0000-1000-8000-00805f9b34fb";
            response: "0000fff1-0000-1000-8000-00805f9b34fb";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    readonly "PC-200-BLE": Readonly<{
        sdkModelId: 104;
        gatt: Readonly<{
            service: "0000fff0-0000-1000-8000-00805f9b34fb";
            command: "0000fff2-0000-1000-8000-00805f9b34fb";
            response: "0000fff1-0000-1000-8000-00805f9b34fb";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    readonly GM_300SNT: Readonly<{
        sdkModelId: 111;
        gatt: Readonly<{
            service: "0000fff0-0000-1000-8000-00805f9b34fb";
            command: "0000fff2-0000-1000-8000-00805f9b34fb";
            response: "0000fff1-0000-1000-8000-00805f9b34fb";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    readonly CMI_PC303: Readonly<{
        sdkModelId: 122;
        gatt: Readonly<{
            service: "0000fff0-0000-1000-8000-00805f9b34fb";
            command: "0000fff2-0000-1000-8000-00805f9b34fb";
            response: "0000fff1-0000-1000-8000-00805f9b34fb";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    readonly "GM_300SNT-BLE": Readonly<{
        sdkModelId: 128;
        gatt: Readonly<{
            service: "0000fff0-0000-1000-8000-00805f9b34fb";
            command: "0000fff2-0000-1000-8000-00805f9b34fb";
            response: "0000fff1-0000-1000-8000-00805f9b34fb";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    readonly "PC-200": Readonly<{
        sdkModelId: 186;
        gatt: Readonly<{
            service: "0000fff0-0000-1000-8000-00805f9b34fb";
            command: "0000fff2-0000-1000-8000-00805f9b34fb";
            response: "0000fff1-0000-1000-8000-00805f9b34fb";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    readonly "QC-200": Readonly<{
        sdkModelId: 187;
        gatt: Readonly<{
            service: "0000fff0-0000-1000-8000-00805f9b34fb";
            command: "0000fff2-0000-1000-8000-00805f9b34fb";
            response: "0000fff1-0000-1000-8000-00805f9b34fb";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    readonly "DUAL-SPP": Readonly<{
        sdkModelId: 191;
        gatt: Readonly<{
            service: "0000fff0-0000-1000-8000-00805f9b34fb";
            command: "0000fff2-0000-1000-8000-00805f9b34fb";
            response: "0000fff1-0000-1000-8000-00805f9b34fb";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
}>;
