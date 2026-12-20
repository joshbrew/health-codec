import type { HealthMetric, HealthSetupAction } from "../api/types.js";
export type HealthRpcErrorCode = "input" | "unauthorized" | "forbidden" | "busy" | "capacity" | "session" | "deadline" | "source" | "transport" | "workflow" | "closed";
/** Diagnostics never carry native exceptions,request parameters,credentials or health records. */
export declare class HealthRpcError extends Error {
    readonly code: HealthRpcErrorCode;
    readonly action?: HealthSetupAction | undefined;
    constructor(code: HealthRpcErrorCode, action?: HealthSetupAction | undefined);
}
export interface HealthRpcCommand {
    readonly operation: string;
    readonly deviceId?: string;
    readonly request?: unknown;
    readonly metric?: HealthMetric;
    readonly streamId?: string;
    readonly command?: string;
}
export type HealthRpcReply = {
    readonly ok: true;
    readonly value: unknown;
} | {
    readonly ok: false;
    readonly error: {
        readonly code: HealthRpcErrorCode;
    };
};
export interface HealthRpcTransport {
    request(command: HealthRpcCommand, options?: {
        signal?: AbortSignal;
    }): Promise<unknown>;
    close(): Promise<void>;
}
/** Bounded request admission for HTTP/socket/custom RPC adapters. Learn only from an authenticated host listing (or a trusted local worker).
 * Separate ordinary/reserved lanes share the configured limit;one additional terminal close is admitted.
 * Admission never grants device permission. Release only when the request has settled or its owning session has been destroyed.
 */
export declare class HealthRpcAdmission {
    readonly maxPending: number;
    private readonly reserved;
    private readonly active;
    constructor(maxPending?: number);
    /** Snapshot advertised reserved names;unknown names or malformed metadata fail before replacing the current policy. */
    learn(listing: unknown): void;
    lane(command: HealthRpcCommand): "ordinary" | "reserved" | "terminal";
    /** No queue. The returned release is idempotent and does not depend on subsequent policy changes. */
    acquire(command: HealthRpcCommand): () => void;
}
