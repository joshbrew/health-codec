import type { ViatomAd5Options, ViatomAd5Connection } from "./types.js";
export declare const viatomAd5Gatt: Readonly<{
    service: "0000ffe0-0000-1000-8000-00805f9b34fb";
    command: "0000fff2-0000-1000-8000-00805f9b34fb";
    response: "0000ffe4-0000-1000-8000-00805f9b34fb";
    maxWriteBytes: 20;
    maxNotifyBytes: 65536;
}>;
/** Frozen SDK50-only BLE binding;the shared engine never guesses a model from bytes/UUIDs. */
export declare const ad5SessionProfile: Readonly<{
    readonly profile: "vtm-ad5-sdk139";
    readonly model: "VTM AD5";
    readonly sdkModelId: 50;
    readonly deviceId: "viatom:vtm-ad5";
    readonly gatt: Readonly<{
        service: "0000ffe0-0000-1000-8000-00805f9b34fb";
        command: "0000fff2-0000-1000-8000-00805f9b34fb";
        response: "0000ffe4-0000-1000-8000-00805f9b34fb";
        maxWriteBytes: 20;
        maxNotifyBytes: 65536;
    }>;
}>;
export declare function createViatomAd5(input: ViatomAd5Options): ViatomAd5Connection;
