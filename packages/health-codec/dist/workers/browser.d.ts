import { SignalWorkerClient, type WorkerOptions } from './client.js';
import type { ProcessorOptions } from '../processing/processor.js';
export { SignalWorkerClient, BackpressureError } from './client.js';
export type { WorkerOptions } from './client.js';
export declare function createBrowserSignalProcessor(config: ProcessorOptions, options?: WorkerOptions & {
    workerUrl?: string | URL;
}): SignalWorkerClient;
