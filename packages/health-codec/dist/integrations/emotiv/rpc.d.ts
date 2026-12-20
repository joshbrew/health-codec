import type { CortexMethod, CortexParams, CortexResults } from './contracts.js';
import { CortexError, type CortexJson, type CortexReply, type CortexObject } from './models.js';
export interface CortexSocket extends EventTarget {
    readonly readyState: number;
    readonly bufferedAmount: number;
    send(text: string): void;
    close(code?: number, reason?: string): void;
    /** Optional native hard-close hook, used only after graceful close exceeds its bound. */
    terminate?(): void;
}
export interface CortexRpcOptions {
    /** Secure Cortex endpoint; remote access requires an explicit allowRemote flag plus host trust/permissions. */
    readonly url?: string;
    readonly allowRemote?: boolean;
    /** Host owns certificate validation. Browser WebSocket is used by default; Node can inject health-codec-node/emotiv's verified TLS factory. */
    readonly createSocket?: (url: string) => CortexSocket | Promise<CortexSocket>;
    readonly signal?: AbortSignal;
    readonly timeoutMs?: number;
    readonly closeTimeoutMs?: number;
    readonly maxPendingRequests?: number;
    readonly maxMessageBytes?: number;
    readonly maxOutboundBytes?: number;
    readonly onMessage?: (value: CortexObject, text: string) => void;
    readonly onError?: (error: CortexError) => void;
}
export interface CortexRpcClient {
    readonly closed: boolean;
    readonly endpoint: string;
    /** Full native method names/parameter/result hints; no automatic token substitution, retry or side-effect suppression. */
    call<M extends CortexMethod>(method: M, params: CortexParams[M], options?: {
        readonly signal?: AbortSignal;
        readonly timeoutMs?: number;
    }): Promise<CortexReply<CortexResults[M]>>;
    stats(): {
        readonly pendingRequests: number;
        readonly requests: number;
    };
    close(): Promise<{
        readonly forced: boolean;
        readonly socketClosed: boolean;
    }>;
}
export declare const cortexInteger: (n: number, min: number, max: number) => number;
export declare function cortexEndpoint(input?: string, allowRemote?: boolean): string;
/** Bounded finite JSON; rejects cycles/getters/unsafe integral values rather than losing native numeric precision silently. */
export declare function validateCortexJson(value: unknown, maxNodes?: number): asserts value is CortexJson;
export declare const cortexTextBytes: (text: string) => number;
/** Single message listener, bounded multiplexing and monotonic request IDs. A deadline/abort closes the uncertain socket; mutations are never retried. */
export declare function connectCortexRpc(input?: CortexRpcOptions): Promise<CortexRpcClient>;
