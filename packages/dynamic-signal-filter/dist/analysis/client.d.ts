import type { PreparedSignalPipeline } from './signal-pipeline-types.js';
import type { AnalysisRecording, EventAnnotation, EventModel, EventScan, ScanEventOptions, TrainEventOptions, AlignedRecording } from './types.js';
import type { EventSimulation, EventSimulationOptions } from './simulator.js';
import type { OnnxEventMetadata } from './onnx.js';
export interface AnalyzerTransport {
    post(message: unknown): void;
    listen(received: (message: {
        id: number;
        result?: unknown;
        error?: string;
    }) => void, failed: (cause: unknown) => void): () => void;
    terminate(): void;
}
export interface EventModelSummary {
    id: string;
    annotations: number;
    featureCount: number;
    trainingRecordingIds: readonly string[];
    labels: {
        label: string;
        background: boolean;
        examples: number;
        durationMs: number;
        durationsMs: readonly number[];
        prototypes: number;
    }[];
}
/** One in-flight operation, bounded timeout and explicit close. Timeout/failure terminates the owner and rejects pending work. */
export declare function createEventAnalyzerClient(transport: AnalyzerTransport, timeoutMs?: number): {
    /** Hydrate optional GPU/ONNX inspection from pipeline weights without fitting twice. */
    loadPrepared: (prepared: PreparedSignalPipeline) => Promise<{
        loaded: string;
    }>;
    register: (recordings: AnalysisRecording[]) => Promise<{
        recordingIds: string[];
    }>;
    simulate: (options?: EventSimulationOptions) => Promise<EventSimulation>;
    train: (annotations: EventAnnotation[], options: TrainEventOptions) => Promise<EventModelSummary>;
    scan: (recordingIds: string[], options?: ScanEventOptions & {
        backend?: 'auto' | 'cpu' | 'webgpu' | 'onnx';
        ortModuleUrl?: string;
    }) => Promise<{
        scans: EventScan[];
        backend: string;
        gpuError?: string;
    }>;
    preview: (recordingId: string, channelKeys?: string[]) => Promise<AlignedRecording>;
    model: () => Promise<EventModel>;
    exportOnnx: () => Promise<{
        bytes: Uint8Array;
        metadata: OnnxEventMetadata;
    }>;
    close: () => void;
};
