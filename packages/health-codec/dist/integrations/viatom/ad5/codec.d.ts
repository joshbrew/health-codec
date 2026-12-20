import type { ViatomAd5Data, ViatomAd5Frame } from "./types.js";
/** Strict fixed17 FF FC stream with shared bounded framing;payload policy remains AD5-specific. */
export declare function createViatomAd5Decoder(): {
    readonly bufferedBytes: number;
    reset(): void;
    finish(): {
        frames: number;
    };
    push(input: Uint8Array): readonly ViatomAd5Frame[];
};
/** Source parses every17-byte report regardless of command;all ignored bytes retained. No synthetic channel roles,units,invalidity or timestamps. */
export declare function decodeViatomAd5Data(frame: ViatomAd5Frame): ViatomAd5Data;
/** Finite source controls only;no arbitrary command writer/checksum is inferred. */
export declare function encodeViatomAd5Control(control: "start-realtime" | "stop-realtime"): Uint8Array;
