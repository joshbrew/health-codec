import type { ViatomPoctorOptions, ViatomPoctorConnection } from "./types.js";
export declare const viatomPoctorGatt: Readonly<{
    service: "00010203-0405-0607-0809-0a0b0c0d1910";
    command: "00010203-0405-0607-0809-0a0b0c0d2b11";
    response: "00010203-0405-0607-0809-0a0b0c0d2b10";
    maxWriteBytes: 20;
    maxNotifyBytes: 65536;
}>;
export declare function snapshotPoctor(input: ViatomPoctorOptions): ViatomPoctorOptions;
/** Passive zero-write Poctor79 receiver. Shared granted GATT/link ownership/lifecycle and bounded ring;no invented query/identity/time/acquisition commands. */
export declare function createViatomPoctor(input: ViatomPoctorOptions): ViatomPoctorConnection;
