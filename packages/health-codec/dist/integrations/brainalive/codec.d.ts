export declare class BrainAliveError extends Error {
    readonly code: "input" | "format" | "configuration";
    constructor(code: "input" | "format" | "configuration");
}
export interface BrainAliveScale {
    /** Host-verified actual differential reference voltage; not inferred from the configuration's raw code. */
    readonly referenceVolts: number;
    /** Expected uninterpreted reference code, used to reject an observed configuration change. */
    readonly referenceRaw: number;
    readonly internalGain: number;
    readonly externalGain: number;
}
export interface BrainAliveOptions {
    readonly scale?: BrainAliveScale;
}
export interface BrainAliveConfiguration {
    readonly kind: "configuration";
    readonly internalGain: number;
    readonly externalGain: number;
    /** Raw uint16 configuration value. Its physical unit/encoding requires firmware verification. */
    readonly referenceRaw: number;
    /** Exact eight bytes, including undocumented fields. No automatic calibration or configuration write. */
    readonly raw: Uint8Array;
}
export interface BrainAliveSignal {
    readonly kind: "signal";
    readonly sampleCount: 5;
    readonly eeg: {
        readonly layout: "sample-major";
        readonly channels: 8;
        readonly sampleCount: 5;
        readonly counts: Int32Array;
        readonly nominalMicrovolts: Float64Array | undefined;
    };
    readonly accelerometer: {
        readonly layout: "sample-major";
        readonly channels: 3;
        readonly sampleCount: 5;
        readonly counts: Int16Array;
        readonly unit: "unknown";
    };
    readonly gyroscope: {
        readonly layout: "sample-major";
        readonly channels: 3;
        readonly sampleCount: 5;
        readonly counts: Int16Array;
        readonly unit: "unknown";
    };
    readonly counters: Uint8Array;
    readonly markers: Uint8Array;
    readonly scale: Readonly<BrainAliveScale> | null;
    /** Complete owned220-byte notification; each44-byte record retains its unknown header/reserved/trailer fields. */
    readonly raw: Uint8Array;
    readonly nativeClock: null;
    readonly hardwareLossKnown: false;
}
export type BrainAliveReading = BrainAliveConfiguration | BrainAliveSignal;
/** Independent, bounded BA_FLEX notification decoder based on the pinned source layout.
 * This is not the leaking native driver and does not allocate one object per sample. No clock, contact quality or measured calibration is invented.
 */
export declare function createBrainAliveDecoder(options?: BrainAliveOptions): Readonly<{
    decode(input: Uint8Array): BrainAliveReading;
}>;
