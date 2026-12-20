import { type EventSimulationOptions } from './simulator.js';
import type { PreparedSignalPipeline } from './signal-pipeline-types.js';
import type { AnalysisRecording, EventAnnotation, ScanEventOptions, TrainEventOptions } from './types.js';
export type AnalysisCommand = {
    kind: 'load-prepared';
    prepared: PreparedSignalPipeline;
} | {
    kind: 'register';
    recordings: AnalysisRecording[];
} | {
    kind: 'simulate';
    options: EventSimulationOptions;
} | {
    kind: 'train';
    annotations: EventAnnotation[];
    options: TrainEventOptions;
} | {
    kind: 'scan';
    recordingIds: string[];
    options?: ScanEventOptions;
    backend?: 'auto' | 'cpu' | 'webgpu' | 'onnx';
    ortModuleUrl?: string;
} | {
    kind: 'preview';
    recordingId: string;
    channelKeys?: string[];
} | {
    kind: 'export-onnx';
} | {
    kind: 'model';
};
/** Worker-owned recording cache. Source arrays are registered once; training/scanning messages contain IDs and annotations. */
export declare function createEventAnalysisSession(): {
    run(command: AnalysisCommand): Promise<unknown>;
    close(): Promise<void>;
};
