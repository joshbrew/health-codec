import type { SignalPipelineOptions } from './signal-pipeline-types.js';
export { createEventAnalyzerClient } from './client.js';
export type { EventModelSummary } from './client.js';
export declare function createBrowserEventAnalyzer(options?: {
    workerUrl?: string | URL;
    timeoutMs?: number;
}): {
    loadPrepared: (prepared: import("./signal-pipeline-types.js").PreparedSignalPipeline) => Promise<{
        loaded: string;
    }>;
    register: (recordings: import("./types.js").AnalysisRecording[]) => Promise<{
        recordingIds: string[];
    }>;
    simulate: (options?: import("./simulator.js").EventSimulationOptions) => Promise<import("./simulator.js").EventSimulation>;
    train: (annotations: import("./types.js").EventAnnotation[], options: import("./types.js").TrainEventOptions) => Promise<import("./client.js").EventModelSummary>;
    scan: (recordingIds: string[], options?: import("./types.js").ScanEventOptions & {
        backend?: 'auto' | 'cpu' | 'webgpu' | 'onnx';
        ortModuleUrl?: string;
    }) => Promise<{
        scans: import("./types.js").EventScan[];
        backend: string;
        gpuError?: string;
    }>;
    preview: (recordingId: string, channelKeys?: string[]) => Promise<import("./types.js").AlignedRecording>;
    model: () => Promise<import("./types.js").EventModel>;
    exportOnnx: () => Promise<{
        bytes: Uint8Array;
        metadata: import("./onnx.js").OnnxEventMetadata;
    }>;
    close: () => void;
};
/** Same fit/process/push/read/export handle as the portable pipeline, owned by a module worker. */
export declare function createBrowserSignalPipeline(options: SignalPipelineOptions, workerOptions?: {
    workerUrl?: string | URL;
    timeoutMs?: number;
}): Promise<import("./signal-pipeline-types.js").SignalPipeline>;
