import type { HealthPage, HistoryCursor, ChangesCursor, RecordOrigin, HealthProvider, HealthMetric } from './types.js';
/** Exact publisher identifiers,not a vendor/physical device registry. Empty is reserved for the unfiltered scope. */
export declare function canonicalHealthOriginIds(input: readonly string[] | undefined): readonly string[];
export declare function sameHealthOriginIds(actual: unknown, expected: readonly string[]): boolean;
export interface ObservedHealthOrigin {
    readonly origin: Readonly<RecordOrigin>; /** Number of upsert changes in this page,not unique records,physical devices or an aggregate measurement. */
    readonly upsertCount: number;
    readonly firstRecordStartTimeMs: number;
    readonly lastRecordEndTimeMs: number;
}
export interface HealthOriginObservation {
    readonly scope: 'page-upserts-only';
    readonly provider: HealthProvider;
    readonly metric: HealthMetric;
    readonly originAppIds: readonly string[];
    readonly hasMore: boolean;
    readonly unattributedDeletionCount: number;
    readonly origins: readonly ObservedHealthOrigin[];
}
/** Inspect one already-read bounded page without scanning history or retaining an ID index. Deleted objects have no publisher metadata.
 * App IDs are exact; manufacturer/model/version remain optional and do not authenticate a physical device. Never infer absence from an empty page. */
export declare function observeHealthOrigins(page: HealthPage<HistoryCursor | ChangesCursor>, options?: {
    readonly maxOrigins?: number;
}): HealthOriginObservation;
