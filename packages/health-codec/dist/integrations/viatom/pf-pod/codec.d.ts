import type { PcOximetryRequest } from "../pc-oximetry/codec.js";
import type { ViatomPfPodFrame } from "./types.js";
export type ViatomPfPodRequest = PcOximetryRequest;
/** Reviewed AA55 framing;family metadata is explicit. */
export declare function createViatomPfPodDecoder(): {
    push(input: Uint8Array): readonly import("../pc-oximetry/types.js").PcOximetryFrame<"pf-pod">[];
    readonly bufferedBytes: number;
    reset(): void;
    finish(): {
        frames: number;
    };
};
/** Finite query/stream/heartbeat vocabulary;no generic clock/reset/identity writer. */
export declare function encodeViatomPfPodRequest(operation: ViatomPfPodRequest, value?: boolean | number): Uint8Array<ArrayBufferLike>;
/** Classic PF/POD selected INFO uses two software bytes,one hardware byte,then original name bytes. */
export declare function decodeViatomPfPodInfo(input: Uint8Array): import("../pc-oximetry/types.js").PcOximetryInfo;
/** Full expected live fields and original raw/extensions;family mismatch is rejected. */
export declare function decodeViatomPfPodData(frame: ViatomPfPodFrame): import("../pc-oximetry/types.js").PcOximetryData;
