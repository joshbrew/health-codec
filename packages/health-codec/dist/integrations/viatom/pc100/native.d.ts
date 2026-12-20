import type { ViatomPc100Options, ViatomPc100Connection } from "./types.js";
export declare const viatomPc100Gatt: Readonly<{
    service: "0000fff0-0000-1000-8000-00805f9b34fb";
    command: "0000fff2-0000-1000-8000-00805f9b34fb";
    response: "0000fff1-0000-1000-8000-00805f9b34fb";
    maxWriteBytes: 20;
    maxNotifyBytes: 65536;
}>;
export declare function snapshotPc100(input: ViatomPc100Options): ViatomPc100Options;
/** Native identity/INFO-only start. Explicit cuff actions,shared ownership/command/framing/queue,no SDK or background poll. */
export declare function createViatomPc100(input: ViatomPc100Options): ViatomPc100Connection;
