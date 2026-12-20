/** Reviewed formatter revision,not a claim about the firmware running on a device. */
export declare const NOVINT_FALCON_PROFILE: 'libnifalcon-f7c727aa-novint-sdk';
export type NovintFalconProfile = typeof NOVINT_FALCON_PROFILE;
export type NovintFalconTriple = readonly [number, number, number];
export type NovintFalconLedMask = 0 | 2 | 4 | 6 | 8 | 10 | 12 | 14;
export declare class NovintFalconError extends Error {
    readonly code: 'format' | 'capacity' | 'closed';
    constructor(code: 'format' | 'capacity' | 'closed');
}
export interface NovintFalconFrame {
    readonly profile: NovintFalconProfile;
    /** Three signed16-bit native encoder counts;no sign/axis inversion or meters inferred. */ readonly encoders: NovintFalconTriple;
    /** Low four bits of the decoded response status byte. */ readonly gripMask: number;
    /** Native3-bit reported homing status,not independent calibration acceptance. */ readonly homingMask: number;
    readonly allEncodersReportedHomed: boolean;
    /** Four-button grip bit observations;no edge events or timestamps are synthesized. */ readonly buttons: Readonly<{
        plus: boolean;
        forward: boolean;
        center: boolean;
        minus: boolean;
    }>;
    readonly status: Readonly<{
        encodedByte: number;
        value: number;
    }>;
    /** Wire byte14 has no established meaning;all values including NUL/delimiters retained. */ readonly unknownByte14: number;
    /** Owned exact16-byte packet,including markers,status and uninterpreted byte14. */ readonly raw: Uint8Array;
}
/** Decode one exact post-FTDI16-byte firmware response. Strict A..P encoder
 * nibbles and known7-bit status layout;byte14 stays opaque. Implements the
 * pinned C++ formatter's signed counts,not its contradictory worked example.
 * No USB access,firmware probing,kinematics,force measurement or output dispatch. */
export declare function decodeNovintFalconFrame(input: Uint8Array): NovintFalconFrame;
export interface NovintFalconCommand {
    /** Native signed16-bit command representation,not N/Nm or a model-approved force range. */ readonly motorCommands: NovintFalconTriple;
    /** Raw implementation bits1..3. Header color labels conflict with protocol comments. */ readonly ledMask?: NovintFalconLedMask;
    /** Pinned formatInput() uses bit0;protocol comments say bit4. No physical homing claim. */ readonly homingMode?: boolean;
}
/** Pure packet encoding only. Never sends or loads anything. Zero commands are
 * representable but are not an acknowledged hardware stop. Future managed
 * output needs separate model/ownership/limits/stop acceptance. Byte14 is fixed
 * to the implementation's zero-reserved value rather than exposing unknown writes. */
export declare function encodeNovintFalconCommand(input: NovintFalconCommand): Uint8Array;
export interface NovintFalconUsbPacket {
    readonly modemStatus: readonly [number, number];
    readonly payload: Uint8Array;
    readonly raw: Uint8Array;
}
/** Strip exactly one native libusb transfer's2 FTDI status bytes. This selected
 * upstream path issues at most64-byte reads. It is not a general arbitrary bulk
 * chunk stripper;FTD2XX/serial payloads have already removed this USB layer.
 * Status-only2-byte transfers yield an empty payload,not disconnect/sample data. */
export declare function decodeNovintFalconUsbPacket(input: Uint8Array): NovintFalconUsbPacket;
export interface NovintFalconFrameDecoderOptions {
    /** Default65536,1..65536. A too-large chunk is rejected before parser state changes. */ readonly maxChunkBytes?: number;
    /** Default256,1..4096. Overflow poisons the decoder until reset;no partial batch is returned. */ readonly maxFramesPerPush?: number;
}
export interface NovintFalconFrameStats {
    readonly receivedBytes: number;
    readonly discardedBytes: number;
    readonly frames: number;
    readonly malformedFrames: number;
    readonly retainedBytes: number;
    readonly failed: boolean;
    readonly closed: boolean;
}
/** Bounded fragment/noise parser for post-FTDI payloads. Retains at most15 bytes
 * between calls;no timers,polling,callbacks or source acquisition. Consumers own
 * downstream backpressure. Preserves all valid frames instead of upstream's
 * last-packet-only state. Counters describe local parsing,not source clocks. */
export declare class NovintFalconFrameDecoder {
    #private;
    constructor(options?: NovintFalconFrameDecoderOptions);
    push(input: Uint8Array): readonly NovintFalconFrame[];
    /** End of source. Returns an owned incomplete tail;never pads/invents a frame. */
    finish(): Readonly<{
        tail: Uint8Array;
        stats: NovintFalconFrameStats;
    }>;
    stats(): NovintFalconFrameStats;
    reset(): void;
}
