import type { ViatomVentilatorFrame, ViatomVentilatorParameters, ViatomVentilatorData } from "./types.js";
import type { ViatomVentilatorQueryData } from "./metadata-types.js";
/** Reuse canonical A5/inverse/u16LE/CRC07 container,with ventilator-owned package type/counter semantics. */
export declare function createViatomVentilatorDecoder(maxPayloadBytes?: number): {
    readonly bufferedBytes: number;
    reset(): void;
    finish(): {
        frames: number;
    };
    push(input: Uint8Array): readonly import("../a5-readonly.js").ViatomA5ReadonlyFrame<"ventilator">[];
};
/** Eight read-only metadata/settings/telemetry queries; no arbitrary command/body encoder. */
export declare function encodeViatomVentilatorQuery(query: keyof ViatomVentilatorQueryData, counter?: number): Uint8Array<ArrayBufferLike>;
export declare function decodeViatomVentilatorParameters(input: Uint8Array): ViatomVentilatorParameters;
/** Explicit plaintext payload boundary. No decryption/key/firmware autodetection is attempted. */
export declare function decodeViatomVentilatorData(frame: ViatomVentilatorFrame, maxSamples?: number, maxRecords?: number): ViatomVentilatorData;
