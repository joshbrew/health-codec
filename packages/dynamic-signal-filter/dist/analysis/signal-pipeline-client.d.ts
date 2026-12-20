import type { AnalyzerTransport } from './client.js';
import type { SignalPipeline, SignalPipelineOptions } from './signal-pipeline-types.js';
/** Same typed handle as the portable API, one worker operation in flight, no unbounded queue. */
export declare function createSignalPipelineClient(transport: AnalyzerTransport, options: SignalPipelineOptions, timeoutMs?: number): Promise<SignalPipeline>;
