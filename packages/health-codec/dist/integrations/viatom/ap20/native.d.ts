import type { ViatomAp20Options, ViatomAp20Connection } from "./types.js";
/** AP20 duplex characteristic;not the FFF transport used by SP20/PC models. */
export declare const viatomAp20Gatt: Readonly<{
    service: "0000ffb0-0000-1000-8000-00805f9b34fb";
    command: "0000ffb2-0000-1000-8000-00805f9b34fb";
    response: "0000ffb2-0000-1000-8000-00805f9b34fb";
    maxWriteBytes: 20;
    maxNotifyBytes: 65536;
}>;
/** Explicit SDK model selections,not discovery aliases or physical acceptance. */
export declare const viatomAp20Profiles: Readonly<{
    readonly "AP-20": Readonly<{
        sdkModelId: 41;
        gatt: Readonly<{
            service: "0000ffb0-0000-1000-8000-00805f9b34fb";
            command: "0000ffb2-0000-1000-8000-00805f9b34fb";
            response: "0000ffb2-0000-1000-8000-00805f9b34fb";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    readonly "AP-20-WPS": Readonly<{
        sdkModelId: 100;
        gatt: Readonly<{
            service: "0000ffb0-0000-1000-8000-00805f9b34fb";
            command: "0000ffb2-0000-1000-8000-00805f9b34fb";
            response: "0000ffb2-0000-1000-8000-00805f9b34fb";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
}>;
export declare function snapshotAp20(input: ViatomAp20Options): ViatomAp20Options;
/** Selected plaintext AP20 data session. Serial+INFO-only default setup,no SDK clock/auth/config/measurement writes.
 * Reuses canonical command/lease/GATT/ring/frame primitives;model-specific payloads and query semantics stay local.
 */
export declare function createViatomAp20(input: ViatomAp20Options): ViatomAp20Connection;
