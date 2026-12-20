import type { ViatomLemOptions, ViatomLemConnection } from "./types.js";
export declare const viatomLemGatt: Readonly<{
    service: "0000ffb0-0000-1000-8000-00805f9b34fb";
    command: "0000ffb1-0000-1000-8000-00805f9b34fb";
    response: "0000ffb2-0000-1000-8000-00805f9b34fb";
    maxWriteBytes: 20;
    maxNotifyBytes: 65536;
}>;
export declare function snapshotLem(input: ViatomLemOptions): ViatomLemOptions;
/** Passive setup and two explicit readonly queries; native actuation/setters are deliberately absent. */
export declare function createViatomLem(input: ViatomLemOptions): ViatomLemConnection;
