import type { AnalysisRecording, EventModel, EventScan, ScanEventOptions } from './types.js';
/** Backends share this kernel contract. Missing windows return NaN, never a fabricated background score. */
export interface TemplateMatcher {
    readonly backend: string;
    match(channels: readonly Float64Array[], template: readonly Float64Array[]): Promise<Float64Array>;
    close?(): void;
}
export interface EventFeatureClassifier {
    readonly labels: readonly string[];
    /** Row-major [rows, features] -> [rows, labels], finite scores in [0,1]. */
    predictBatch(features: Float64Array, rows: number, featureCount: number): Promise<Float64Array>;
    close?(): void | Promise<void>;
}
export interface EventScanBackends {
    templateMatcher?: TemplateMatcher;
    featureClassifier?: EventFeatureClassifier;
}
/** Double-precision CPU reference; prefix statistics normalize each complete window and FFT accelerates long correlations. */
export declare function normalizedCorrelation(channels: readonly Float64Array[], template: readonly Float64Array[]): Float64Array;
/** Offline event scan. Clock/unit checks and preprocessing are identical to training. Adjacent same-label hits are suppressed; different labels may overlap. */
export declare function scanEventModel(model: EventModel, recording: AnalysisRecording, options?: ScanEventOptions, backends?: EventScanBackends): Promise<EventScan>;
