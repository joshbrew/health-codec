import type { AnalysisRecording } from './types.js';
import type { PipelineRunOptions, SignalLabel, SignalPipelineOptions } from './signal-pipeline-types.js';
export type SignalPipelineCommand = {
    kind: 'create';
    options: SignalPipelineOptions;
} | {
    kind: 'fit';
    recordings: AnalysisRecording | readonly AnalysisRecording[];
    labels: readonly SignalLabel[];
} | {
    kind: 'process' | 'push';
    recording: AnalysisRecording;
    options?: PipelineRunOptions;
} | {
    kind: 'export' | 'reset';
};
export declare function createSignalPipelineSession(): {
    run(command: SignalPipelineCommand): Promise<unknown>;
    close(): void;
};
/** Only fresh result arrays are transferable. Worker caches and fitted weights are untouched. */
export declare function pipelineResultTransfers(result: unknown): ArrayBuffer[];
