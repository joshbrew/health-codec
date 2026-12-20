import type { ViatomPc100Frame, ViatomPc100Data, ViatomPc100Info } from "./types.js";
export type ViatomPc100Request = "identity" | "native-id" | "info" | "bp-unit" | "bp-start" | "bp-stop";
/** One canonical AA55/reflectedCRC8 framer;PC100 maps command/state fields to its native meaning. */
export declare const createViatomPc100Decoder: () => {
    readonly bufferedBytes: number;
    reset: () => void;
    finish: () => {
        frames: number;
    };
    push(bytes: Uint8Array): {
        family: "pc100";
        command: number;
        parameterRaw: number;
        declaredLength: number;
        payload: Uint8Array<ArrayBufferLike>;
        raw: Uint8Array<ArrayBufferLike>;
    }[];
};
/** Finite SDK queries and explicit cuff controls;no calibration/unit/clock/factory writer or invented realtime poll. */
export declare function encodeViatomPc100Request(operation: ViatomPc100Request): Uint8Array;
/** Exactly three native INFO bytes;SDK routes every other51 body length to its finger-out notification branch. */
export declare function decodeViatomPc100Info(input: Uint8Array): ViatomPc100Info;
/** Native public BP/oximetry plus reviewed auxiliary module counts/statuses;raw extensions always preserved. */
export declare function decodeViatomPc100Data(frame: ViatomPc100Frame): ViatomPc100Data;
