import type { MyFitnessPalCsvOptions, MyFitnessPalCsvEvent } from './myfitnesspal.js';
export interface MyFitnessPalWorkerLike {
    postMessage(message: unknown, transfer?: Transferable[]): void;
    addEventListener(type: string, listener: EventListener): void;
    removeEventListener(type: string, listener: EventListener): void;
    terminate(): void;
}
export interface MyFitnessPalWorkerOptions extends MyFitnessPalCsvOptions {
    readonly onBatch: (events: readonly MyFitnessPalCsvEvent[]) => void | Promise<void>;
    readonly batchSize?: number;
    readonly timeoutMs?: number;
    readonly workerFactory?: () => MyFitnessPalWorkerLike;
}
/** Owns/transfers a byte snapshot; one outstanding batch, acknowledged only after the async consumer finishes. */
export declare function readMyFitnessPalCsvInWorker(input: Uint8Array, options: MyFitnessPalWorkerOptions): Promise<void>;
export interface MyFitnessPalWorkerPort {
    postMessage(message: unknown): void;
    onMessage(listener: (message: any) => void): void;
}
/** Runtime for a dedicated browser or host-owned Node worker. No timers, threads or parsing start on import. */
export declare function startMyFitnessPalWorker(port: MyFitnessPalWorkerPort): void;
