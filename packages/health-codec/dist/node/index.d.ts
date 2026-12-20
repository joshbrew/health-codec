import type { ProcessorOptions } from '../processing/processor.js';
import type { SignalWorkerClient, WorkerOptions } from '../workers/client.js';
export { BackpressureError } from '../workers/client.js';
export declare function createNodeSignalProcessor(config: ProcessorOptions, options?: WorkerOptions): SignalWorkerClient;
