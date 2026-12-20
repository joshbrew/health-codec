import { type SourceIdentity } from '../../core/index.js';
import { type CortexRpcOptions, type CortexRpcClient } from './rpc.js';
import type { CortexMethod, CortexParams, CortexResults } from './contracts.js';
import { CortexError, type CortexStream, type CortexObject, type CortexReply, type CortexSession, type CortexHeadset, type CortexSubscribeResult, type CortexUnsubscribeResult, type CortexWarning } from './models.js';
import { type CortexBatch } from './streams.js';
export interface CortexCredentials {
    readonly clientId: string;
    readonly clientSecret: string; /** Optional paid-license selection/debit; never invented by the adapter. */
    readonly license?: string;
    readonly debit?: number;
}
export declare const cortexLifecycleMethods: readonly ['authorize', 'generateNewToken', 'requestAccess', 'hasAccessRight', 'createSession', 'updateSession', 'subscribe', 'unsubscribe'];
export type CortexManagedMethod = Exclude<CortexMethod, typeof cortexLifecycleMethods[number]>;
export type CortexScopedParams<M extends CortexManagedMethod> = Omit<CortexParams[M], 'cortexToken' | 'session' | 'headset' | 'headsetId' | 'clientId' | 'clientSecret'>;
export interface CortexDeviceOptions extends Omit<CortexRpcOptions, 'onMessage' | 'onError'> {
    readonly source: SourceIdentity;
    readonly headsetId: string;
    readonly expectedUser: string;
    readonly expectedApplicationId?: string;
    readonly credentials: CortexCredentials | (() => CortexCredentials | Promise<CortexCredentials>);
    /** Existing private token, still checked against the actual current Launcher account/session. No storage is enabled by default. */
    readonly initialToken?: string;
    /** Await host persistence before publishing/using a newly issued token. No token is copied into sensor data/stats. */
    readonly onToken?: (token: string) => void | Promise<void>;
    /** Default open does not consume activation quota. EEG requires explicit active selection or activate(). */
    readonly sessionStatus?: 'open' | 'active';
    /** Explicit selected-headset connect; bounded500ms setup checks only. No automatic discovery refresh/ongoing scan. */
    readonly connectHeadset?: boolean;
    readonly setupTimeoutMs?: number;
    readonly batchSamples?: {
        readonly eeg?: number;
        readonly mot?: number;
    };
    readonly maxBufferedBatches?: number;
    readonly maxBufferedBytes?: number;
    readonly onBatch: (batch: CortexBatch) => void | Promise<void>;
    readonly onWarning?: (warning: CortexWarning, raw: CortexObject) => void;
    readonly onError?: (error: CortexError) => void;
}
export interface CortexStopReport {
    readonly response: CortexReply<CortexUnsubscribeResult>; /** Undelivered coordinator tail data,not silently discarded. Callback/app-owned data is separate. */
    readonly partialBatches: readonly CortexBatch[];
}
export interface CortexCloseReport {
    readonly forced: boolean;
    readonly sessionCloseAcknowledged: boolean;
    readonly socketClosed: boolean;
    readonly partialSamples: number;
}
export interface CortexConnection {
    /** Full typed native RPC escape hatch. Direct calls bypass managed identity/lifecycle; do not mix unmanaged session changes with this coordinator. */
    readonly rpc: CortexRpcClient;
    readonly session: CortexSession;
    readonly headset: CortexHeadset;
    readonly closed: boolean;
    subscribe(streams: readonly CortexStream[]): Promise<CortexReply<CortexSubscribeResult>>;
    unsubscribe(streams?: readonly CortexStream[]): Promise<CortexStopReport | undefined>;
    /** Full published recording/marker/profile/BCI/headset tools with this connection's token/session/headset injected. No automatic writes/exports/training. */
    call<M extends CortexManagedMethod>(method: M, params: CortexScopedParams<M>): Promise<CortexReply<CortexResults[M]>>;
    /** Explicit activation can consume licensed quota. Never triggered by a getter. */
    activate(): Promise<CortexReply<CortexSession>>;
    /** Explicit token renewal,not per-sample login or hidden polling. Host persistence completes before adoption. */
    refreshToken(): Promise<void>;
    stats(): {
        readonly receivedSamples: number;
        readonly pendingBatches: number;
        readonly retainedBytes: number;
        readonly partialSamples: number;
    };
    close(): Promise<CortexCloseReport>;
}
export declare class CortexSubscriptionError extends CortexError {
    readonly response: CortexReply<CortexSubscribeResult | CortexUnsubscribeResult>;
    constructor(response: CortexReply<CortexSubscribeResult | CortexUnsubscribeResult>);
}
/** Host-owned Launcher/user/headset/session workflow. No first-device choice,live-session adoption,implicit debit,cloud opt-out change or recording. */
export declare function connectCortex(input: CortexDeviceOptions): Promise<CortexConnection>;
