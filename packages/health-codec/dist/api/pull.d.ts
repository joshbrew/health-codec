import { healthGetters } from "./types.js";
import type { LocalReadRequest } from "./callback.js";
import type { HealthMetric, HealthOperationContext, HealthPayload, HealthSourceInfo } from "./types.js";
/** A pull session may already acquire in a native ring. The common layer adds no prefetch or sample queue. */
export interface PullConnection {
    readonly closed: boolean;
    readonly ready?: Promise<unknown>;
    close(): unknown;
}
export interface PullRoute<C, R> {
    /** Independent native ring/socket identity. Omit to share one exclusive reader across all routes. */
    readonly readerKey?: string;
    /** Native nonblocking pull; null means no data yet. Never poll independently of the common consumer. */
    readonly read: (connection: C) => Promise<R | null>;
    /** Synchronous projection. undefined skips an unrelated batch; skipped batches are counted, not retained. */
    readonly select: (reading: R, connection: C) => unknown;
    /** Extract the source payload when read() returns it alongside a projection. Defaults to the entire reading. */
    readonly raw?: (reading: R) => unknown;
}
type Routes<C, R> = Partial<Record<HealthMetric, PullRoute<C, R>>>;
type Selected<T> = T extends {
    select: (...args: never[]) => infer D;
} ? Exclude<D, undefined> : never;
/** A route with a more specific read result keeps that raw shape in its hints. */
type RouteRaw<T, Fallback> = T extends {
    raw: (...args: never[]) => infer Raw;
} ? Raw : T extends {
    read: (...args: never[]) => Promise<infer R>;
} ? Exclude<R, null> : Fallback;
export interface PullDeviceOptions<Input, C extends PullConnection, R, M extends Routes<C, R>> {
    readonly id: string;
    readonly transport: HealthSourceInfo["transport"];
    /** If setup fails after acquiring native resources, an error may carry an own data
     * property closeResult with the original native close receipt. It is retained on
     * api.lastCloseResult even when no connection handle could be returned. */
    readonly connect: (input: Input, signal: AbortSignal) => C | Promise<C>;
    readonly routes: M;
    /** Optional descriptor/selection checks, after native ready and before common readiness. */
    readonly validate?: (connection: C, input: Input) => void | Promise<void>;
    /** Finite sources may mark a checked final reading. Evaluated before projection/yield; streams then finish without another pull. */
    readonly isDone?: (reading: R) => boolean;
    /** Empty pulls back off from 10ms to 250ms by default; no timer remains while a frame is yielded or the reader is idle. */
    readonly emptyPollMs?: number;
    readonly maxEmptyPollMs?: number;
    /** Maximum unrelated batches per requested reading, default64; prevents an endless hot discard loop. */
    readonly maxSkippedReadings?: number;
}
export type PullDeviceDefinition<Input, C extends PullConnection, R, M extends Routes<C, R>> = {
    readonly id: string;
    readonly transport: HealthSourceInfo["transport"];
    readonly setup: (input: Input, context: HealthOperationContext) => Promise<{
        readonly status: "ready";
        readonly session: C;
    }>;
    readonly disconnect: (context: HealthOperationContext<C>) => Promise<void>;
    /** Full active native session, demand-driven pull counters and original close report. */
    readonly api: {
        connection(): C;
        stats(): Readonly<{
            pulls: number;
            emptyPulls: number;
            ignored: number;
            delivered: number;
        }>;
        readonly lastCloseResult: Awaited<ReturnType<C["close"]>> | undefined;
    };
    readonly streams: {
        readonly [K in keyof M]: (request: LocalReadRequest | undefined, context: HealthOperationContext<C>) => AsyncGenerator<HealthPayload<Selected<M[K]>, RouteRaw<M[K], R>>>;
    };
} & {
    readonly [K in keyof M as K extends HealthMetric ? (typeof healthGetters)[K] : never]: (request: LocalReadRequest | undefined, context: HealthOperationContext<C>) => Promise<HealthPayload<Selected<M[K]>, RouteRaw<M[K], R>>>;
};
/** Own one native session and one consumer lease. Raw identities/clocks are untouched; abort/fault closes the owned session.
 * Normal getter completion/iterator return releases the reader but leaves the session/native acquisition alive until disconnect.
 * Native idle leases/ring overwrite remain visible native behavior; no keepalive, reconnection or background drain is invented.
 */
export declare function pullDevice<Input, C extends PullConnection, R, M extends Routes<C, R>>(options: PullDeviceOptions<Input, C, R, M>): PullDeviceDefinition<Input, C, R, M>;
export {};
