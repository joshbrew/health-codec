export type WindowKind = 'hann' | 'hamming' | 'blackman' | 'rectangular';
export declare function windowCoefficients(count: number, kind?: WindowKind): Float64Array;
export declare function nextPowerOfTwo(count: number): number;
/** Radix-2 complex FFT. Forward is unnormalized; inverse divides by N. Owns both returned buffers. */
export declare function fft(realInput: ArrayLike<number>, imaginaryInput?: ArrayLike<number>, inverse?: boolean): {
    real: Float64Array<ArrayBuffer>;
    imaginary: Float64Array<ArrayBuffer>;
};
/** Valid, real cross-correlation. FFT path is selected for longer templates; gaps must be masked by the caller. */
export declare function correlateValid(values: ArrayLike<number>, template: ArrayLike<number>, method?: 'auto' | 'direct' | 'fft'): Float64Array;
export interface PowerSpectrum {
    frequenciesHz: Float64Array;
    density: Float64Array;
    segments: number;
    skippedSegments: number;
    binWidthHz: number;
}
/** One-sided Welch PSD, units input-unit²/Hz. Constant detrending is per segment; invalid segments are explicitly skipped. */
export declare function welchSpectrum(values: ArrayLike<number>, sampleRateHz: number, options?: {
    segmentSamples?: number;
    overlapSamples?: number;
    window?: WindowKind;
}): PowerSpectrum;
/** Bin-width integration, including bins with centers in [lowHz, highHz). */
export declare function spectralBandPower(spectrum: PowerSpectrum, lowHz: number, highHz: number): number;
