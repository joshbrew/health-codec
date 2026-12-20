import { type LocalCallbacks, type LocalConnection, type CallbackDeviceDefinition } from "./callback.js";
import type { HealthMetric } from "./types.js";
/** Host-selected notification source. No radio discovery, SDK configuration or transport is synthesized. */
export interface NotificationConnection extends LocalConnection {
    start?(): unknown | Promise<unknown>;
    stop?(): unknown | Promise<unknown>;
}
export interface NotificationSourceOptions<Input, C extends NotificationConnection> {
    readonly id?: string;
    readonly transport?: string;
    /** Supply complete notification boundaries; await push for credit where possible. Callback-only sources must handle rejected pushes. */
    readonly connect: (input: Input, callbacks: LocalCallbacks<Uint8Array>, signal: AbortSignal) => Promise<C>;
    readonly maxBufferedReadings?: number;
    readonly maxBufferedBytes?: number;
}
export interface NotificationDecoder<R, Stats = undefined> {
    decode(bytes: Uint8Array): R;
    reset?(): void;
    stats?(): Stats;
}
export type NotificationSelection<R> = Partial<Record<HealthMetric, (reading: R) => unknown>>;
export type NotificationSelected<F, R> = F extends (reading: R) => infer Output ? Output : never;
export type NotificationNativeStop<C> = C extends {
    stop: () => infer Output;
} ? Awaited<Output> : C extends {
    stop?: () => infer Output;
} ? Awaited<Output> | undefined : undefined;
export type NotificationRoutes<C, R, Selection, Stats> = {
    [K in keyof Selection]: {
        select: (r: R) => NotificationSelected<Selection[K], R>;
        start: (c: C) => Promise<void>;
        stop: (c: C) => Promise<{
            native: NotificationNativeStop<C>;
            decoder: Stats | undefined;
        }>;
    };
};
/** Internal shared callback lifecycle for independently decoded, host-owned notification sources. */
export declare function notificationDevice<Input, C extends NotificationConnection, R, Routes extends NotificationSelection<R>, Stats = undefined>(id: string, options: NotificationSourceOptions<Input, C>, createDecoder: () => NotificationDecoder<R, Stats>, select: Routes): CallbackDeviceDefinition<Input, C, R, NotificationRoutes<C, R, Routes, Stats>>;
