export { finite, integer, positive } from './validation.js';
/** Streaming filters. Coefficients and state use JS float64; no allocations/trigonometry in step(). */
export interface Filter {
    step(value: number): number;
    reset(): void;
}
export type BiquadType = 'lowpass' | 'highpass' | 'bandpass' | 'notch' | 'allpass' | 'peak' | 'lowshelf' | 'highshelf';
export type FilterSpec = {
    type: BiquadType;
    frequencyHz: number;
    q?: number;
    gainDb?: number;
} | {
    type: 'butterworth-lowpass' | 'butterworth-highpass';
    frequencyHz: number;
    order?: number;
} | {
    type: 'bandpass-range';
    lowHz: number;
    highHz: number;
    order?: number;
} | {
    type: 'mains';
    frequencyHz: 50 | 60;
    harmonics?: number;
    q?: number;
} | {
    type: 'dc-block';
    frequencyHz: number;
} | {
    type: 'moving-average' | 'moving-rms' | 'median';
    samples: number;
} | {
    type: 'ema';
    timeConstantMs: number;
} | {
    type: 'rectify';
} | {
    type: 'affine';
    scale: number;
    offset?: number;
    outputUnit: string;
} | {
    type: 'fir';
    coefficients: readonly number[];
};
export declare function frequency(value: number, sampleRateHz: number): number;
export interface BiquadCoefficients {
    b0: number;
    b1: number;
    b2: number;
    a1: number;
    a2: number;
}
/** RBJ/W3C cookbook. Shelves use Q parameterization; default Q gives shelf slope S=1. */
export declare function designBiquad(type: BiquadType, frequencyHz: number, sampleRateHz: number, q?: number, gainDb?: number): Readonly<BiquadCoefficients>;
export declare class Biquad implements Filter {
    private z1;
    private z2;
    readonly coefficients: Readonly<BiquadCoefficients>;
    constructor(coefficients: Readonly<BiquadCoefficients>);
    step(x: number): number;
    reset(): void;
}
/** Complex frequency response: useful for inspecting designs before acquisition. */
export declare function biquadResponse(c: BiquadCoefficients, frequencyHz: number, sampleRateHz: number): {
    magnitude: number;
    phaseRadians: number;
};
/** Even-order Butterworth SOS; each section has its own pole Q, rather than repeated identical Q. */
export declare function butterworth(type: 'lowpass' | 'highpass', cutoffHz: number, sampleRateHz: number, order?: number): Filter;
/** Odd-length Hamming-windowed sinc lowpass, normalized to unity DC; delay=(taps-1)/2 samples. */
export declare function designFIRLowpass(cutoffHz: number, sampleRateHz: number, taps?: number): number[];
export declare function createFilter(spec: FilterSpec, sampleRateHz: number): Filter;
