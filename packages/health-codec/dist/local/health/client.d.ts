import type { HealthClientAvailability } from './types.js';
import type { ChangesCursor, ChangesOptions, HealthClientOptions, HealthMetric, HealthPage, HealthPermissions, HealthProvider, HealthRecord, HistoryCursor, HistoryOptions } from './types.js';
export declare class NativeHealthBusyError extends Error {
    constructor();
}
export declare class HealthCursorResetRequired extends Error {
    readonly provider: HealthProvider;
    readonly metric: HealthMetric;
    constructor(provider: HealthProvider, metric: HealthMetric);
}
declare function createClient(provider: HealthProvider, options: HealthClientOptions): Readonly<{
    provider: HealthProvider;
    source: Readonly<import("../../core/source.js").SourceIdentity>;
    originAppIds: readonly string[];
    readonly closed: boolean;
    readonly inFlight: number;
    close(): void;
    availability({ signal }?: {
        signal?: AbortSignal;
    }): Promise<HealthClientAvailability>;
    readAccess(requested: readonly HealthMetric[], { signal }?: {
        signal?: AbortSignal;
    }): Promise<HealthPermissions>;
    requestReadAccess(requested: readonly HealthMetric[], { signal }?: {
        signal?: AbortSignal;
    }): Promise<HealthPermissions>;
    historyPage: <M extends HealthMetric>(input: HistoryOptions & {
        metric: M;
    }) => Promise<HealthPage<HistoryCursor, M>>;
    changesPage: <M extends HealthMetric>(input: ChangesOptions & {
        metric: M;
    }) => Promise<HealthPage<ChangesCursor, M>>;
    history<M extends HealthMetric>(input: HistoryOptions & {
        metric: M;
    }): AsyncGenerator<HealthPage<HistoryCursor, M>, void, unknown>;
    changes<M extends HealthMetric>(input: ChangesOptions & {
        metric: M;
    }): AsyncGenerator<HealthPage<ChangesCursor, M>, void, unknown>;
    beginChanges(metric: HealthMetric, { signal }?: {
        signal?: AbortSignal;
    }): Promise<ChangesCursor>;
}>;
export declare function createHealthKit(options: HealthClientOptions): Omit<ReturnType<typeof createClient>, 'beginChanges'>;
export declare function createHealthConnect(options: HealthClientOptions): Readonly<{
    provider: HealthProvider;
    source: Readonly<import("../../core/source.js").SourceIdentity>;
    originAppIds: readonly string[];
    readonly closed: boolean;
    readonly inFlight: number;
    close(): void;
    availability({ signal }?: {
        signal?: AbortSignal;
    }): Promise<HealthClientAvailability>;
    readAccess(requested: readonly HealthMetric[], { signal }?: {
        signal?: AbortSignal;
    }): Promise<HealthPermissions>;
    requestReadAccess(requested: readonly HealthMetric[], { signal }?: {
        signal?: AbortSignal;
    }): Promise<HealthPermissions>;
    historyPage: <M extends HealthMetric>(input: HistoryOptions & {
        metric: M;
    }) => Promise<HealthPage<HistoryCursor, M>>;
    changesPage: <M extends HealthMetric>(input: ChangesOptions & {
        metric: M;
    }) => Promise<HealthPage<ChangesCursor, M>>;
    history<M extends HealthMetric>(input: HistoryOptions & {
        metric: M;
    }): AsyncGenerator<HealthPage<HistoryCursor, M>, void, unknown>;
    changes<M extends HealthMetric>(input: ChangesOptions & {
        metric: M;
    }): AsyncGenerator<HealthPage<ChangesCursor, M>, void, unknown>;
    beginChanges(metric: HealthMetric, { signal }?: {
        signal?: AbortSignal;
    }): Promise<ChangesCursor>;
}>;
/** Stable upsert/deletion key; connection IDs may change between foreground sync sessions. */
export declare function healthRecordKey(record: Pick<HealthRecord, 'source' | 'provider' | 'metric' | 'id'>): string;
export {};
