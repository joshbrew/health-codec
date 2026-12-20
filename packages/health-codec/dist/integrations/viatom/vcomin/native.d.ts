import type { ViatomVcominOptions, ViatomVcominConnection } from "./types.js";
/** Shared reviewed FFF UUID constants do not identify a product or select its decoder. */
export declare const viatomVcominGatt: Readonly<{
    service: "0000fff0-0000-1000-8000-00805f9b34fb";
    command: "0000fff2-0000-1000-8000-00805f9b34fb";
    response: "0000fff1-0000-1000-8000-00805f9b34fb";
    maxWriteBytes: 20;
    maxNotifyBytes: 65536;
}>;
export declare function snapshotVcomin(input: ViatomVcominOptions): ViatomVcominOptions;
/** SDK21 passive receiver,complete native tuples,one13-byte-charge FIFO and canonical owned GATT lifetime. */
export declare function createViatomVcomin(input: ViatomVcominOptions): ViatomVcominConnection;
