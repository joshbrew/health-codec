export interface MediaPipeWorkerPort {
    postMessage(value: unknown, transfer?: Transferable[]): void;
    onMessage(listener: (value: unknown) => void): void;
}
/** Original task boundary. No imports/models/WASM until init;only this worker owns the task and its input frames. */
export declare function startMediaPipeWorker(port: MediaPipeWorkerPort): void;
