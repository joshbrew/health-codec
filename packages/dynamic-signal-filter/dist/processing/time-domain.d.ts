/** Removes a constant or least-squares linear trend from each finite run; never fits across a gap. */
export declare function detrend(values: ArrayLike<number>, mode?: 'constant' | 'linear'): Float64Array;
/** Z-score over finite samples; missing values remain NaN and constant runs become zero. */
export declare function standardize(values: ArrayLike<number>): Float64Array;
/** Backward derivative in units/second. The first sample and gap boundaries have no derivative. */
export declare function derivative(values: ArrayLike<number>, sampleRateHz: number): Float64Array;
export interface SignalPeak {
    index: number;
    value: number;
    prominence: number;
}
/** Plateau-aware local maxima. Greedy height-prioritized distance suppression is deterministic. */
export declare function findPeaks(values: ArrayLike<number>, options?: {
    minHeight?: number;
    minDistanceSamples?: number;
    minProminence?: number;
    prominenceRadius?: number;
}): SignalPeak[];
