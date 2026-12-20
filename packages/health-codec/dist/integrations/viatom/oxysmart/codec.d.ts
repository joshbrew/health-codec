import type { PcOximetryRequest } from "../pc-oximetry/codec.js";
import type { ViatomOxySmartFrame } from "./types.js";
export type ViatomOxySmartRequest = PcOximetryRequest;
/** Reviewed AA55 framing;family metadata is explicit. */
export declare function createViatomOxySmartDecoder(): {
    push(input: Uint8Array): readonly import("../pc-oximetry/types.js").PcOximetryFrame<"oxysmart">[];
    readonly bufferedBytes: number;
    reset(): void;
    finish(): {
        frames: number;
    };
};
/** Finite query/stream/heartbeat vocabulary;no generic clock/reset/identity writer. */
export declare function encodeViatomOxySmartRequest(operation: ViatomOxySmartRequest, value?: boolean | number): Uint8Array<ArrayBufferLike>;
/** OxySmart selected INFO uses two software bytes,one hardware byte,then original name bytes. */
export declare function decodeViatomOxySmartInfo(input: Uint8Array): import("../pc-oximetry/types.js").PcOximetryInfo;
/** Full expected live fields and original raw/extensions;family mismatch is rejected. */
export declare function decodeViatomOxySmartData(frame: ViatomOxySmartFrame): import("../pc-oximetry/types.js").PcOximetryData;
