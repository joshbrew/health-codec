import type { AlignedRecording, AnalysisRecipe, AnalysisRecording } from './types.js';
export declare function recordingSampleCount(recording: AnalysisRecording): number;
/** Aligns native streams on a common time grid AFTER verifying clock mappings, units, ordering and acquisition identity.
 * Contiguous packet fragments are joined before filtering; gaps remain NaN and overlapping packets are rejected.
 */
export declare function alignRecording(recording: AnalysisRecording, recipe: AnalysisRecipe, maxSamples?: number): AlignedRecording;
/** Extracts an interval into N phase-aligned points. Annotation time remains in the original recording clock. */
export declare function annotationWindow(recording: AlignedRecording, startTimeMs: number, endTimeMs: number, count: number, edge?: 'missing' | 'extend'): Float64Array[];
