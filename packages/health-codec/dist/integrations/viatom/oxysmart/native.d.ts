import type { ViatomOxySmartOptions, ViatomOxySmartConnection } from "./types.js";
/** Exact SDK1.3.9 model14/NUS/F0 selection. The model ID is registry evidence,not a reported device identity.
 * No name/UUID autodetection,firmware fallback or classic/A5 aliasing.
 */
export declare const viatomOxySmartProfiles: Readonly<{
    readonly OxySmart: Readonly<{
        sdkModelId: 14;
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
}>;
export declare const oxySmartConfiguration: Readonly<{
    readonly profile: "oxysmart-sdk139";
    readonly family: "oxysmart";
    readonly profiles: Readonly<{
        readonly OxySmart: Readonly<{
            sdkModelId: 14;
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
    }>;
}>;
export declare function snapshotOxySmart(input: ViatomOxySmartOptions): ViatomOxySmartOptions;
/** Subscribe and pin complete native serial+F0 INFO before explicitly requested streams.
 * Accepts one granted browser/Capacitor-compatible device or injected host BLE link;no chooser or backend install.
 * Returns the shared bounded live queue,typed native queries/controls and owned optional heartbeat/cleanup.
 */
export declare function createViatomOxySmart(input: ViatomOxySmartOptions): ViatomOxySmartConnection;
