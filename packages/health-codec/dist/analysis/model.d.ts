import type { AnalysisRecording, EventAnnotation, EventModel, TrainEventOptions } from './types.js';
export declare function normalizedShape(values: Float64Array): Float64Array;
/** Uses EVERY supplied example: compact multi-prototype waveform aggregation plus a fitted standardized feature centroid.
 * All fitted feature scaling is learned from the annotation windows alone. No unlabeled/held-out examples are used.
 */
export declare function trainEventModel(recordings: readonly AnalysisRecording[], annotations: readonly EventAnnotation[], options: TrainEventOptions): EventModel;
export declare function featureClassScores(model: EventModel, values: readonly Float64Array[], sampleRateHz: number): Float64Array;
export declare function featureScoresFromVector(model: EventModel, features: Float64Array): Float64Array;
