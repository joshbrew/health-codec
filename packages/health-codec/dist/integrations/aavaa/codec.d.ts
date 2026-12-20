export declare class AavaaV3Error extends Error {
    readonly code: "input" | "format" | "capacity" | "failed" | "truncated";
    constructor(code: "input" | "format" | "capacity" | "failed" | "truncated");
}
export interface AavaaV3Options {
    /** Pin the actual firmware's float byte order. The audited x86 native driver implicitly assumes little endian. */
    readonly floatByteOrder: "little" | "big";
    /** Pin the actual firmware's uint32 tick byte order. No host-endian reinterpret cast. */
    readonly tickByteOrder: "little" | "big";
    /** Optional host-verified analog settings; nominal scaling only, never implicit SDK4.5V/gain12 defaults. */
    readonly scale?: {
        readonly referenceVolts: number;
        readonly gain: number;
    };
}
export interface AavaaV3Batch {
    readonly sampleCount: number;
    readonly electrical: {
        readonly layout: "sample-major";
        readonly sampleCount: number;
        readonly channels: 8;
        readonly values: Float32Array;
        readonly unit: "unknown";
        readonly nominalMicrovolts: Float64Array | undefined;
    };
    /** Three signed big-endian int16 words. Their physical units/axis convention are not verified. Not an accelerometer/gyro getter. */
    readonly rotation: {
        readonly layout: "sample-major";
        readonly sampleCount: number;
        readonly channels: 3;
        readonly words: Int16Array;
        readonly unit: "unknown";
    };
    readonly counters: Uint8Array;
    readonly batteryBytes: Uint8Array;
    readonly imuStatus: Uint8Array;
    readonly ticks: Uint32Array;
    /** Source-documented nominal10us tick; raw uint32 values remain separate, with no rollover extension or UTC inference. */
    readonly nominalTickSeconds: 0.00001;
    readonly scale: Readonly<NonNullable<AavaaV3Options["scale"]>> | null;
    readonly wireFormat: {
        readonly floatByteOrder: "little" | "big";
        readonly tickByteOrder: "little" | "big";
        readonly rotationByteOrder: "big";
    };
    /** Complete owned47-byte records. NaN payload bits, unknown status fields and exact wire floats remain available here. */
    readonly raw: Uint8Array;
    readonly hardwareLossKnown: false;
}
export interface AavaaV3Notification {
    readonly kind: "signal-notification";
    /** Original owned notification, including undocumented1-byte or3-byte envelope prefix. */
    readonly raw: Uint8Array;
    readonly prefixBytes: 1 | 3;
    readonly batch: AavaaV3Batch | null;
    readonly pendingBytes: number;
}
export interface AavaaV3Status {
    readonly kind: "status";
    readonly raw: Uint8Array;
    /** The native source copies bytes after the first prefix, beginning with '@'. Encoding/field meanings are not inferred. */
    readonly body: Uint8Array;
}
/** Explicit non-streaming status path; not automatically mixed into acquisition frames. */
export declare function decodeAavaaV3Status(input: Uint8Array): AavaaV3Status;
/** Independent bounded V3 wire decoder. The host must select normal signal mode and validate the actual firmware/byte orders.
 * Notifications follow the pinned layout:244 bytes=>3-byte prefix;2..243 bytes=>1-byte prefix. No CRC, identity or quality attestation is implied.
 */
export declare function createAavaaV3Decoder(options: AavaaV3Options): Readonly<{
    decodeFrames: (input: Uint8Array) => AavaaV3Batch;
    decode(input: Uint8Array): AavaaV3Notification;
    /** Validate a finite capture. A common getter may stop mid-record; inspect stop diagnostics instead of silently treating it as complete. */
    finish(): void;
    /** Only reset at an explicit source acquisition boundary; never use this to hide corrupt live data. */
    reset(): void;
    stats(): Readonly<{
        pendingBytes: number;
        failed: boolean;
        notifications: number;
        frames: number;
    }>;
}>;
