import { type FitEvent, type FitReadOptions } from './fit.js';
export interface FitWorkerLike {
    postMessage(message: unknown, transfer?: Transferable[]): void;
    addEventListener(type: string, listener: EventListener): void;
    removeEventListener(type: string, listener: EventListener): void;
    terminate(): void;
}
export interface FitWorkerOptions extends FitReadOptions {
    /** Awaited before acknowledging the batch. There is at most one outstanding batch. */
    onBatch(events: readonly FitEvent[]): void | Promise<void>;
    batchSize?: number;
    /** Startup, processing and consumer acknowledgement deadline, default 30 seconds. */
    timeoutMs?: number;
    workerFactory?(): FitWorkerLike;
}
/** One import per isolated worker; copies input then transfers the owned snapshot. */
export declare function readFitInWorker(input: Uint8Array, options: FitWorkerOptions): Promise<void>;
export interface FitWorkerPort {
    postMessage(message: unknown, transfer?: Transferable[]): void;
    onMessage(listener: (message: any) => void): void;
}
/** Shared runtime for browser workers and an explicit host-owned Node worker entry. */
export declare function startFitWorker(port: FitWorkerPort): void;
