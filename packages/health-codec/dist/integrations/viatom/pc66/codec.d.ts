import type { PcOximetryRequest } from "../pc-oximetry/codec.js";
import type { ViatomPc66Frame } from "./types.js";
export type ViatomPc66Request = PcOximetryRequest;
/** Reviewed AA55 framing;family metadata is explicit. */
export declare function createViatomPc66Decoder(): {
    push(input: Uint8Array): readonly import("../pc-oximetry/types.js").PcOximetryFrame<"pc66">[];
    readonly bufferedBytes: number;
    reset(): void;
    finish(): {
        frames: number;
    };
};
/** Finite query/stream/heartbeat vocabulary;no generic clock/reset/identity writer. */
export declare function encodeViatomPc66Request(operation: ViatomPc66Request, value?: boolean | number): Uint8Array<ArrayBufferLike>;
/** PC-66B selected INFO uses two software bytes,one hardware byte,then original name bytes. */
export declare function decodeViatomPc66Info(input: Uint8Array): import("../pc-oximetry/types.js").PcOximetryInfo;
/** Full expected live fields and original raw/extensions;family mismatch is rejected. */
export declare function decodeViatomPc66Data(frame: ViatomPc66Frame): import("../pc-oximetry/types.js").PcOximetryData;
