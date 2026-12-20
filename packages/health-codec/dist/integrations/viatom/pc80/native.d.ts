import type { ViatomPc80NativeOptions, ViatomPc80NativeFeed, ViatomPc80Calendar } from "./native-types.js";
export declare const viatomPc80Gatt: Readonly<{
    service: "0000fff0-0000-1000-8000-00805f9b34fb";
    command: "0000fff2-0000-1000-8000-00805f9b34fb";
    response: "0000fff1-0000-1000-8000-00805f9b34fb";
    maxWriteBytes: 20;
    maxNotifyBytes: 16384;
}>;
/** Native clock payload is binary second/minute/hour/day/month/yearLE/weekday,not the seven-byte BCD result calendar. */
export declare function encodeViatomPc80Time(input: ViatomPc80Calendar): Uint8Array;
/** Direct selected PC80 communication with explicit continuous or opt-in verified fixed SCP transfer. No scan,measurement control,automatic clock sync or retries. */
export declare function createViatomPc80(input: ViatomPc80NativeOptions): ViatomPc80NativeFeed;
