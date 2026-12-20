export interface UniformResampleOptions {
    sourceRateHz: number;
    targetRateHz: number;
    /** Output sample zero, measured in source sample positions; may be fractional. */
    startSample?: number;
    count?: number;
    /** Half-width at unity ratio. Downsampling widens the kernel to retain anti-alias rejection. */
    halfWidth?: number;
    /** Default 90% of the smaller Nyquist frequency. */
    cutoffHz?: number;
    /** Missing is the scientific default. Extend is useful for finite, explicitly padded templates. */
    edge?: 'missing' | 'extend';
}
/** Offline windowed-sinc resampling with anti-alias filtering. NaNs/gaps propagate; no extrapolated timestamps.
 * Phase weights are cached under a bounded coefficient budget. Output is owned; input is never mutated.
 * The centered kernel uses past AND future samples, and is not a zero-latency live filter.
 */
export declare function resampleUniform(input: ArrayLike<number>, options: UniformResampleOptions): Float64Array;
