import { type PupilCoreMessage } from "./models.js";
import { type PupilCoreImageOptions, type PupilCoreRgbaReading } from "./media.js";
export interface PupilCoreImageWorkerLike {
    postMessage(message: unknown, transfer?: Transferable[]): void;
    addEventListener(type: string, listener: EventListener): void;
    removeEventListener(type: string, listener: EventListener): void;
    terminate(): unknown;
}
export interface PupilCoreImageWorkerOptions extends PupilCoreImageOptions {
    /** Startup plus decode deadline,default15s,max120s. Timeout/cancel terminates this worker. */ readonly timeoutMs?: number;
    /** Optional host-owned Node/browser worker adapter. Called lazily,once,not once per frame. */ readonly workerFactory?: () => PupilCoreImageWorkerLike;
}
export interface PupilCoreImageWorker {
    readonly closed: boolean;
    /** Exclusive demand: busy rejects,no queue. Default copies before transfer and preserves the caller's bytes.
     * transferInput=true explicitly detaches complete owned raw frame buffers; pooled/subview/shared buffers reject.
     */
    decode(message: PupilCoreMessage<"frame">, options?: {
        readonly signal?: AbortSignal;
        readonly transferInput?: boolean;
    }): Promise<PupilCoreRgbaReading>;
    close(): void;
}
/** Reusable optional module worker for raw expansion/WebCodecs JPEG. No imports/open/network/download at construction.
 * Output is the existing data/raw payload with transferable pixel and original multipart buffers.
 */
export declare function createPupilCoreImageWorker(input?: PupilCoreImageWorkerOptions): PupilCoreImageWorker;
export interface PupilCoreImageWorkerPort {
    postMessage(message: unknown, transfer?: Transferable[]): void;
    onMessage(listener: (message: unknown) => void): void;
}
/** Runtime for an explicit browser/Node worker. The host owns this isolated worker.
 * One in-flight job and no frame queue; decoded native bytes are authoritative inside the image decoder.
 */
export declare function startPupilCoreImageWorker(port: PupilCoreImageWorkerPort): void;
