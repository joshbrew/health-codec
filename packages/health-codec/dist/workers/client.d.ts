import { type SignalBlock } from '../processing/block.js';
import type { ProcessedBlock, ProcessorOptions } from '../processing/processor.js';
export interface WorkerPort {
    post(message: unknown, transfer: ArrayBuffer[]): void;
    listen(message: (value: any) => void, failed: (error: Error) => void): () => void;
    terminate(): void;
}
export interface WorkerOptions {
    maxInFlight?: number;
    timeoutMs?: number;
}
export declare class BackpressureError extends Error {
    constructor();
}
export declare function transferBuffers(block: SignalBlock): ArrayBuffer[];
/** One message per block, bounded requests, no raw history, code strings, eval or hidden retry loops. */
export declare class SignalWorkerClient {
    private port;
    private config;
    private options;
    readonly ready: Promise<void>;
    private pending;
    private nextId;
    private stopped;
    private unlisten;
    constructor(port: WorkerPort, config: ProcessorOptions, options?: WorkerOptions);
    get inFlight(): number;
    get closed(): boolean;
    private request;
    /** Await ready first. Default structured clone preserves caller buffers; transfer explicitly detaches them. */
    process(block: SignalBlock, { transfer }?: {
        transfer?: boolean;
    }): Promise<ProcessedBlock>;
    reset(): Promise<void>;
    release(source: SignalBlock['source'], streamId: string): Promise<void>;
    close(error?: Error): void;
}
