import { healthGetters } from './types.js';
import type { HealthMetric, HealthOperationContext, HealthPayload, HealthSourceInfo } from './types.js';
export interface LocalReadRequest {
    readonly signal?: AbortSignal;
}
export interface LocalConnection {
    readonly closed: boolean;
    /** The common bridge awaits close and retains any native cleanup receipt. */
    close(): unknown;
}
/** Await push() in credit/ACK-based producers. Callback-only transports must handle rejection through fail(). */
export interface LocalCallbacks<Reading> {
    push(reading: Reading): Promise<void>;
    fail(error?: unknown): void;
}
export interface LocalRoute<Connection, Reading> {
    /** Pure synchronous selector; undefined means this native reading does not belong to this metric. Preserve the native object or return an explicit projection. */
    readonly select: (reading: Reading, connection: Connection) => unknown;
    readonly start?: (connection: Connection) => unknown;
    readonly stop?: (connection: Connection) => unknown;
}
type Routes<C, R> = Partial<Record<HealthMetric, LocalRoute<C, R>>>;
type Selected<T> = T extends {
    select: (...args: never[]) => infer Data;
} ? Exclude<Data, undefined> : never;
type StopResult<T> = T[keyof T] extends infer Route ? Route extends {
    stop: (...args: never[]) => infer Value;
} ? Awaited<Value> : never : never;
export interface LocalBufferStats {
    readonly retainedReadings: number;
    readonly retainedBytes: number;
    readonly received: number;
    readonly delivered: number;
    readonly ignored: number;
    readonly discarded: number;
}
export interface CallbackDeviceOptions<Input, Connection extends LocalConnection, Reading, MetricRoutes extends Routes<Connection, Reading>> {
    readonly id: string;
    readonly transport: HealthSourceInfo['transport'];
    /** Construction is inert. This function runs only during setup and receives a lifetime signal, independent of individual read deadlines. */
    readonly connect: (input: Input, callbacks: LocalCallbacks<Reading>, signal: AbortSignal) => Promise<Connection>;
    readonly routes: MetricRoutes;
    /** Count the full retained backing buffers, not just view lengths; native metadata should also fit your estimate. No payload is cloned. */
    readonly retainedBytes: (reading: Reading) => number;
    /** Default4, maximum64, including the reading currently held by a consumer. Overflow closes the source rather than silently dropping data. */
    readonly maxBufferedReadings?: number;
    /** Default1MiB, maximum64MiB. This is an additional bridge bound; native byte/packet limits still apply. */
    readonly maxBufferedBytes?: number;
    /** Passive sources can retain bounded data before the first read; explicitly started protocols should use false. Default true. */
    readonly bufferWhileIdle?: boolean;
}
export type CallbackDeviceDefinition<Input, C extends LocalConnection, R, M extends Routes<C, R>> = {
    readonly id: string;
    readonly transport: HealthSourceInfo['transport'];
    readonly setup: (input: Input, context: HealthOperationContext) => Promise<{
        readonly status: 'ready';
        readonly session: C;
    }>;
    readonly disconnect: (context: HealthOperationContext<C>) => Promise<void>;
    /** Full active native tools and acquisition diagnostics. */
    readonly api: {
        /** Active native connection, with all its original methods/JSDoc. Throws closed before setup or after disconnection. Do not mix native stream commands with an active common reader. */
        connection(): C;
        /** Buffer/flow counters only; no samples, credentials or native exception text. */
        bufferStats(): LocalBufferStats;
        readonly lastStopResult: StopResult<M> | undefined;
        /** Most recent session's native cleanup receipt, when the adapter returns one. */
        readonly lastCloseResult: Awaited<ReturnType<C['close']>> | undefined;
    };
    readonly streams: {
        readonly [K in keyof M]: (request: LocalReadRequest | undefined, context: HealthOperationContext<C>) => AsyncGenerator<HealthPayload<Selected<M[K]>, R>>;
    };
} & {
    readonly [K in keyof M as K extends HealthMetric ? (typeof healthGetters)[K] : never]: (request: LocalReadRequest | undefined, context: HealthOperationContext<C>) => Promise<HealthPayload<Selected<M[K]>, R>>;
};
export declare class LocalDeviceError extends Error {
    readonly code: 'busy' | 'closed' | 'aborted' | 'capacity' | 'invalid-output' | 'source-error';
    constructor(code: 'busy' | 'closed' | 'aborted' | 'capacity' | 'invalid-output' | 'source-error');
}
/** Callback-to-iterator bridge. One consumer per physical session; ACK/credit remains held until the consumer advances or closes.
 * Abort/deadline closes the physical session, so an abandoned control/read cannot keep sampling unnoticed.
 * No timers, polling, payload copies, worker imports or SDK dependencies are introduced here.
 */
export declare function callbackDevice<Input, C extends LocalConnection, R, M extends Routes<C, R>>(options: CallbackDeviceOptions<Input, C, R, M>): CallbackDeviceDefinition<Input, C, R, M>;
export {};
