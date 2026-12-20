import type { ViatomSp20Options, ViatomSp20Connection } from "./types.js";
/** Explicit model registry selections,not device-reported identity or marketing-name aliases. */
export declare const viatomSp20Profiles: Readonly<{
    readonly "SP-20": Readonly<{
        sdkModelId: 51;
        gatt: Readonly<{
            service: "0000fff0-0000-1000-8000-00805f9b34fb";
            command: "0000fff2-0000-1000-8000-00805f9b34fb";
            response: "0000fff1-0000-1000-8000-00805f9b34fb";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    readonly "SP-20-BLE": Readonly<{
        sdkModelId: 93;
        gatt: Readonly<{
            service: "0000fff0-0000-1000-8000-00805f9b34fb";
            command: "0000fff2-0000-1000-8000-00805f9b34fb";
            response: "0000fff1-0000-1000-8000-00805f9b34fb";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    readonly "SP-20-WPS": Readonly<{
        sdkModelId: 99;
        gatt: Readonly<{
            service: "0000fff0-0000-1000-8000-00805f9b34fb";
            command: "0000fff2-0000-1000-8000-00805f9b34fb";
            response: "0000fff1-0000-1000-8000-00805f9b34fb";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
}>;
export declare function snapshotSp20(input: ViatomSp20Options): ViatomSp20Options;
/** Selected plaintext SP20 data session. Serial+INFO-only default setup,no SDK clock/auth/config/measurement writes.
 * Reuses canonical command/lease/GATT/ring/frame primitives;model-specific payloads and query semantics stay local.
 */
export declare function createViatomSp20(input: ViatomSp20Options): ViatomSp20Connection;
