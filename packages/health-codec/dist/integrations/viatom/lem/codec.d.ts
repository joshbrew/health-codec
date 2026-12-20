import type { ViatomLemFrame, ViatomLemData } from "./types.js";
/** Only audited readonly queries. Source CRC includes its still-zero checksum slot and excludes the final FE. */
export declare function encodeViatomLemQuery(query: "info" | "battery"): Uint8Array;
/** Strict aligned SDK27 frame policy; source receive path checks neither trailer byte. */
export declare function createViatomLemDecoder(maxFrameBytes?: number): {
    readonly bufferedBytes: number;
    reset(): void;
    finish(): {
        frames: number;
    };
    push(input: Uint8Array): readonly ViatomLemFrame[];
};
/** Complete source fields. Six bytes are required for INFO, fixing the SDK's five-byte admission/six-byte read inconsistency. */
export declare function decodeViatomLemData(frame: ViatomLemFrame): ViatomLemData;
