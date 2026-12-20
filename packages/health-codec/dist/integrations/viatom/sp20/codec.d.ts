import type { ViatomSp20Frame, ViatomSp20Data, ViatomSp20Info } from "./types.js";
export type ViatomSp20Request = "info" | "serial" | "battery" | "config" | "parameters" | "wave";
/** Canonical strict AA55/type/u8-length/message/body/reflectedCRC8 framing. */
export declare const createViatomSp20Decoder: () => {
    push(input: Uint8Array): readonly import("../pc-oximetry/types.js").PcOximetryFrame<"sp20">[];
    readonly bufferedBytes: number;
    reset(): void;
    finish(): {
        frames: number;
    };
};
/** Selected read-only queries and explicit feeds. No clock/config/factory/measurement/auth writer or invented heartbeat. */
export declare function encodeViatomSp20Request(operation: ViatomSp20Request, value?: number | boolean): Uint8Array;
/** Exact hexadecimal nibble INFO view;does not replace native name with a host Bluetooth name. */
export declare function decodeViatomSp20Info(input: Uint8Array): ViatomSp20Info;
/** Complete selected SP20 query/live/config/temperature fields and unmodified raw/extensions. */
export declare function decodeViatomSp20Data(frame: ViatomSp20Frame): ViatomSp20Data;
