/** Fixed-capacity FIFO for acquisition/windows. Overflow is explicit; never grows or silently drops. */
export declare class SampleRing {
    readonly capacity: number;
    private buffer;
    private head;
    private count;
    constructor(capacity: number);
    get size(): number;
    push(values: ArrayLike<number>): void;
    readInto(output: Float64Array): number;
    reset(): void;
}
/** Welford statistics; invalid samples are counted and excluded, never silently imputed. */
export declare function signalStats(values: ArrayLike<number>): {
    count: number;
    invalid: number;
    mean: number;
    variance: number;
    rms: number;
    min: number;
    max: number;
};
/** Orientation-independent vector magnitude; axes must already use the same physical unit. */
export declare function vectorMagnitude(x: ArrayLike<number>, y: ArrayLike<number>, z: ArrayLike<number>): Float64Array;
/** Byte-view-safe signed 24-bit ADC decoding; separate from calibration/filtering. */
export declare function readInt24(view: DataView, offset: number, littleEndian?: boolean): number;
/** Finite fixed-size framing across arbitrary serial/SDK packet splits. No unbounded byte accumulator. */
export declare class FixedFrameDecoder {
    readonly frameBytes: number;
    private buffer;
    private length;
    constructor(frameBytes: number);
    push(bytes: Uint8Array, emit: (frame: Uint8Array) => void): void;
    reset(): void;
}
/** Timestamp arithmetic in the caller's clock domain; does not equate device clocks with host time. */
export declare function sampleTime(startTimeMs: number, sampleIndex: number, sampleRateHz: number): number;
