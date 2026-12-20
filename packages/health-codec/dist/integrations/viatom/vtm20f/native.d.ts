import type { ViatomVtm20fOptions, ViatomVtm20fConnection } from "./types.js";
export declare const viatomVtm20fGatt: Readonly<{
    service: "0000ffe0-0000-1000-8000-00805f9b34fb";
    command: "0000fff2-0000-1000-8000-00805f9b34fb";
    response: "0000ffe4-0000-1000-8000-00805f9b34fb";
    maxWriteBytes: 20;
    maxNotifyBytes: 65536;
}>;
export declare function snapshotVtm20f(input: ViatomVtm20fOptions): ViatomVtm20fOptions;
/** Passive SDK15 parameters/one-point PPG and full opaque records on one owned byte/count ring. */
export declare function createViatomVtm20f(input: ViatomVtm20fOptions): ViatomVtm20fConnection;
