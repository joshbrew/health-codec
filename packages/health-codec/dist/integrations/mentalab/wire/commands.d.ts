import type { MentalabCommand, MentalabEncodedCommand } from "./native-types.js";
export declare function encodeMentalabCommand(input: MentalabCommand, commandStamp: Uint8Array): MentalabEncodedCommand;
/** Exact source byte truncation,not a clock conversion or synchronization statement. */
export declare function mentalabCommandStamp(unixNanoseconds: bigint): Uint8Array;
export declare function mentalabUsbStreamCommand(start: boolean): Uint8Array;
