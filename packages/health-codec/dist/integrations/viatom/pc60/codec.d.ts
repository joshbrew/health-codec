import type { PcOximetryRequest } from "../pc-oximetry/codec.js";
import type { ViatomPc60Frame } from "./types.js";
export type ViatomPc60Request = PcOximetryRequest;
/** Reviewed AA55 framing;family metadata is explicit. */
export declare function createViatomPc60Decoder(): {
    push(input: Uint8Array): readonly import("../pc-oximetry/types.js").PcOximetryFrame<"pc60">[];
    readonly bufferedBytes: number;
    reset(): void;
    finish(): {
        frames: number;
    };
};
/** Finite query/stream/heartbeat vocabulary;no generic clock/reset/identity writer. */
export declare function encodeViatomPc60Request(operation: ViatomPc60Request, value?: boolean | number): Uint8Array<ArrayBufferLike>;
export declare function decodeViatomPc60Info(input: Uint8Array, format: "f0" | "0f"): import("../pc-oximetry/types.js").PcOximetryInfo;
/** Full expected live fields and original raw/extensions;family mismatch is rejected. */
export declare function decodeViatomPc60Data(frame: ViatomPc60Frame): import("../pc-oximetry/types.js").PcOximetryData;
