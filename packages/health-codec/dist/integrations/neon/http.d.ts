import { type NeonNativeMethods, type NeonNativeResponse, type NeonStatusEntry, type NeonConnectedSensor, type NeonSensorName, type NeonEnvelope } from './models.js';
import { type NeonStatusWatchOptions, type NeonStatusUpdate } from './watch-status.js';
export interface NeonClient {
    readonly origin: string;
    readonly expectedDeviceId: string;
    call<K extends keyof NeonNativeMethods>(method: K, input: NeonNativeMethods[K]['input'], request?: {
        readonly signal?: AbortSignal;
    }): Promise<NeonNativeResponse<NeonNativeMethods[K]['output']>>;
    getStatus(request?: {
        readonly signal?: AbortSignal;
    }): Promise<NeonNativeResponse<NeonNativeMethods['status']['output']>>;
    /** One verified-origin websocket, bounded queue, no automatic reconnect; unknown components and native lexical JSON survive. */
    watchStatus(options?: NeonStatusWatchOptions): AsyncGenerator<NeonNativeResponse<NeonStatusUpdate>>;
    close(): void;
}
export interface NeonClientOptions {
    /** Explicit Companion HTTP origin. No credentials, arbitrary path/query, redirects or guessed device selection. */ readonly origin: string;
    readonly expectedDeviceId: string;
    readonly fetch?: typeof globalThis.fetch;
    readonly authorize?: () => void | Promise<void>;
    readonly timeoutMs?: number;
    readonly maxResponseBytes?: number;
}
export declare function validateNeonStatusEntry(value: unknown): NeonStatusEntry;
/** Exact device-origin HTTP API; no retry/replay of recording/cancel/event writes. Every call is owner-authorized and identity-pinned. */
export declare function createNeonClient(input: NeonClientOptions): NeonClient;
/** Select exactly one connected stream from native status; never pick a phone or silently fall back between transports. */
export declare function selectNeonSensor(status: NeonEnvelope<readonly NeonStatusEntry[]>, sensor: NeonSensorName, connectionType?: 'DIRECT' | 'WEBSOCKET'): NeonConnectedSensor;
