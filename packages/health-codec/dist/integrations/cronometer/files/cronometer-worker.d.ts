import type { CronometerCsvOptions, CronometerCsvEvent } from './cronometer.js';
export interface CronometerWorkerLike {
    postMessage(message: unknown, transfer?: Transferable[]): void;
    addEventListener(type: string, listener: EventListener): void;
    removeEventListener(type: string, listener: EventListener): void;
    terminate(): void;
}
export interface CronometerWorkerOptions extends CronometerCsvOptions {
    readonly onBatch: (events: readonly CronometerCsvEvent[]) => void | Promise<void>;
    readonly batchSize?: number;
    readonly timeoutMs?: number;
    readonly workerFactory?: () => CronometerWorkerLike;
}
/** Owns/transfers a byte snapshot; one outstanding batch, acknowledged only after the async consumer finishes. */
export declare function readCronometerCsvInWorker(input: Uint8Array, options: CronometerWorkerOptions): Promise<void>;
export interface CronometerWorkerPort {
    postMessage(message: unknown): void;
    onMessage(listener: (message: any) => void): void;
}
/** Runtime for a dedicated browser or host-owned Node worker. No timers, threads or parsing start on import. */
export declare function startCronometerWorker(port: CronometerWorkerPort): void;
