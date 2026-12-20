import type { BytePortErrorCode } from "../../local/ports.js";
/** Profile numbers in the manufacturer's ANT Analog Manual Rev A. They are host
 * configuration, not sensor-model detection or a complete ANT+ implementation. */
export type MoxyConverterProfile = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
export interface MoxyChannelAssignment {
    /** Converter radio channel, integer 1..15 (not an analog output number). */
    readonly channel: number;
    readonly profile: MoxyConverterProfile;
}
export interface MoxyDecodeOptions {
    /** Snapshot of the converter's known configuration. Unassigned channels stay raw. */
    readonly channels?: readonly MoxyChannelAssignment[];
}
export interface MoxyDecoderOptions extends MoxyDecodeOptions {
    /** Strict by default. Resync explicitly discards corrupt bytes and counts them. */
    readonly corruption?: "strict" | "resync";
    /** Integer 1..1048576, default 65536; checked before walking input. */
    readonly maxChunkBytes?: number;
}
export interface MoxyMuscleOxygen {
    readonly thb: {
        /** All 12 native bits, including codes whose validity is unspecified. */
        readonly raw: number;
        readonly value: number;
        readonly scale: 0.01;
        /** No physical concentration unit is established by the converter manual.
         * The separate Moxy5 owner's manual describes tHb as a relative measure;
         * do not reinterpret this field as g/dL or infer sensor generation. */
        readonly unit: null;
    };
    readonly smo2: {
        /** All 10 native bits; no sentinel guessed and no value clamped. */
        readonly raw: number;
        readonly value: number;
        readonly scale: 0.1;
        readonly unit: "%";
        /** Range check only, not a validity/quality or clinical interpretation. */
        readonly inDocumentedDisplayRange: boolean;
    };
    /** The selected manual provides no complete missing/status/sentinel contract. */
    readonly validity: "not-defined-by-selected-manual";
}
export interface MoxyConverterFrame {
    readonly protocol: "moxy-ant-serial-rev-a";
    readonly channel: number;
    readonly pageNumber: number;
    /** Owned 20-byte converter envelope; this is not a raw ANT serial message. */
    readonly raw: Uint8Array;
    /** Owned, unedited eight-byte ANT data page, decoded low nibble first. */
    readonly page: Uint8Array;
    /** Frozen host assertion only; channel alone cannot identify a profile. */
    readonly assignment: MoxyChannelAssignment | undefined;
    /** Present only for explicitly assigned profile 1 and data page 1. */
    readonly muscleOxygen: MoxyMuscleOxygen | undefined;
    /** There is no converter checksum, sequence, sensor ID or native timestamp. */
    readonly integrity: "framing-only-no-checksum";
}
export interface MoxyDecoderStats {
    readonly consumedBytes: number;
    readonly acceptedFrames: number;
    readonly framingErrors: number;
    readonly discardedBytes: number;
    readonly pendingBytes: number;
    readonly faulted: boolean;
}
export interface MoxyConverterDecoder {
    /** Synchronous streaming, no output queue. Returning false from emit pauses at
     * that frame's end. Return value is the exact consumed prefix of this chunk;
     * the caller owns and must retain/re-submit any remainder. Callback exceptions
     * propagate and fault this decoder until reset. Reentrant calls are rejected. */
    feed(bytes: Uint8Array, emit: (frame: MoxyConverterFrame) => boolean | void): number;
    /** Check an explicit end of input; partial frames fail instead of being padded. */
    finish(): void;
    /** Discard partial state and clear all counters and faults, retaining options. */
    reset(): void;
    stats(): MoxyDecoderStats;
}
export declare class MoxyError extends Error {
    readonly code: BytePortErrorCode | "format" | "truncated" | "state";
    constructor(code: BytePortErrorCode | "format" | "truncated" | "state");
}
