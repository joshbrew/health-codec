import type { ViatomAp20Frame, ViatomAp20Data, ViatomAp20Info, ViatomAp20Stream } from "./types.js";
export type ViatomAp20Request = "info" | "serial" | "battery" | "config" | ViatomAp20Stream;
/** Canonical strict AA55 framing,259-byte scratch,CRC8 reflected8C/init0. */
export declare const createViatomAp20Decoder: () => {
    push(input: Uint8Array): readonly import("../pc-oximetry/types.js").PcOximetryFrame<"ap20">[];
    readonly bufferedBytes: number;
    reset(): void;
    finish(): {
        frames: number;
    };
};
/** Read-only queries or explicit boolean feeds. Config0 follows SDK dispatch toF0/84;1..4 use0F/91. */
export declare function encodeViatomAp20Request(operation: ViatomAp20Request, value?: number | boolean): Uint8Array;
/** Exact SDK nibble and signed-byte-to-char name views,beside original bytes. */
export declare function decodeViatomAp20Info(input: Uint8Array): ViatomAp20Info;
/** All four sensor feeds,identity,battery,read-only configs and feed ACK bodies. Unknown pairs remain opaque. */
export declare function decodeViatomAp20Data(frame: ViatomAp20Frame): ViatomAp20Data;
