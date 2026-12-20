import type { AnalysisRecording, EventModel } from './types.js';
import type { PipelineSignal, PortableEventModel, PreparedSignalPipeline, SignalLabel, CanonicalPipelineLabel } from './signal-pipeline-types.js';
export declare const sampleBudget = 1048576;
export declare function pipelineLabels(recordings: readonly AnalysisRecording[], labels: readonly SignalLabel[], channels: readonly string[]): CanonicalPipelineLabel[];
export declare function mappedBlock(recording: AnalysisRecording, block: AnalysisRecording['streams'][number]): {
    start: number;
    rate: number;
    scale: number;
    offset: number;
};
/** Native samples on the explicit analysis clock; no hidden resampling or gap filling. */
export declare function pipelineSignal(recording: AnalysisRecording, role: string): PipelineSignal;
/** Slice before any computation; copies only when ownership is requested. */
export declare function pipelineWindow(recording: AnalysisRecording, from?: number, through?: number, own?: boolean): AnalysisRecording;
export declare function portableDetector(model: EventModel): PortableEventModel;
export declare function restoreDetector(value: PreparedSignalPipeline): EventModel;
