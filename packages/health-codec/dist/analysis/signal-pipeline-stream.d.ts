import type { AnalysisRecording } from './types.js';
/** One bounded native ring per used physical channel. Appends are allocation-free
 * after setup; snapshots own their arrays. Missing acquisition intervals stay NaN.
 */
export declare function createPipelineStream(roles: readonly string[], historyMs: number): {
    clear(): void;
    push(recording: AnalysisRecording, through?: number): AnalysisRecording;
};
