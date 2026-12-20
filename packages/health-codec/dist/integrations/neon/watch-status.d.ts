import { type NeonStatusEntry, type NeonJson, type NeonNativeResponse } from './models.js';
export interface NeonStatusSocket {
    readonly readyState: number;
    close(code?: number, reason?: string): void;
    addEventListener(type: string, listener: EventListener): void;
    removeEventListener(type: string, listener: EventListener): void;
}
export interface NeonStatusWatchOptions {
    readonly signal?: AbortSignal;
    readonly socketFactory?: (url: string) => NeonStatusSocket;
    readonly maxQueuedMessages?: number;
    readonly maxQueuedBytes?: number;
    readonly maxMessageBytes?: number;
    readonly connectTimeoutMs?: number;
}
export interface NeonStatusUpdate {
    readonly entries: readonly NeonStatusEntry[];
    readonly native: NeonJson;
}
/** Private implementation of the client's canonical watchStatus method. Status messages may be one component or a status envelope. */
export declare function watchStatus(options: NeonStatusWatchOptions, context: {
    readonly origin: string;
    readonly expectedDeviceId: string;
    readonly lifetime: AbortSignal;
    readonly setup: (signal: AbortSignal) => Promise<void>;
    readonly authorize: (signal: AbortSignal) => Promise<void>;
}): AsyncGenerator<NeonNativeResponse<NeonStatusUpdate>>;
