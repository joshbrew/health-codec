import type * as M from "./models.js";
import type { HuaweiDataType, HuaweiFieldName } from "./data-types.js";
/** Known fields narrow for explicitly selected catalog types. A custom type retains the general native value model. */
export interface HuaweiTypedValue<Type extends string> extends M.HuaweiSamplePointValue {
    readonly fieldName: Type extends HuaweiDataType ? HuaweiFieldName<Type> : string;
}
export interface HuaweiTypedPoint<Type extends string> extends M.HuaweiSamplePoint {
    readonly dataTypeName: Type;
    readonly value: readonly HuaweiTypedValue<Type>[];
}
export interface HuaweiTypedHealthRecord<Type extends string> extends M.HuaweiHealthRecord {
    readonly dataTypeName: Type;
    readonly value: readonly HuaweiTypedValue<Type>[];
}
/** UTC query instants in milliseconds. Each request is limited to the endpoint's documented window. */
export interface HuaweiTimeRange {
    readonly fromMs: number;
    readonly toMs: number;
}
/** Native 19-digit nanosecond instants. Use strings or bigint, never rounded Number values. */
export interface HuaweiNanoRange {
    readonly startTime: string | bigint;
    readonly endTime: string | bigint;
}
export interface HuaweiPageQuery {
    readonly limit?: number;
    readonly cursor?: string;
}
export interface HuaweiDayRange {
    readonly startDay: string;
    readonly endDay: string;
    readonly timeZone: string;
}
export type HuaweiSampleSelector = {
    readonly dataTypeName: string;
    readonly dataCollectorId?: never;
} | {
    readonly dataCollectorId: string;
    readonly dataTypeName?: never;
};
/** Interval and calendar-period grouping are mutually exclusive. Native groups retain their own boundaries/units. */
export type HuaweiGrouping = {
    readonly duration: number;
    readonly groupPeriod?: never;
} | {
    readonly duration?: never;
    readonly groupPeriod: {
        readonly timeZone: string;
        readonly unit: "day" | "week" | "month";
        readonly value: number;
    };
};
export interface HuaweiSampleQuery extends HuaweiTimeRange {
    readonly polymerizeWith: readonly HuaweiSampleSelector[];
}
export interface HuaweiStatisticsQuery extends HuaweiSampleQuery {
    readonly groupByTime?: HuaweiGrouping;
}
export type HuaweiActivityQuery = (HuaweiTimeRange & {
    readonly cursor?: never;
}) | {
    readonly cursor: string;
    readonly fromMs?: never;
    readonly toMs?: never;
};
export interface HuaweiActivityFilters {
    readonly activityType?: readonly number[];
    readonly detailDataType?: readonly string[];
    readonly sourceType?: readonly (0 | 1 | 2 | 3 | 4 | 5)[];
    readonly order?: "endTimeDesc";
}
export interface HuaweiHealthRecordQuery<Type extends string = string> extends HuaweiNanoRange {
    readonly dataType: Type;
    readonly subDataType?: readonly string[];
}
export interface HuaweiCollectorPage {
    readonly dataCollector: readonly M.HuaweiDataCollector[];
    readonly cursor?: string;
    readonly [extension: string]: unknown;
}
export interface HuaweiSampleHistory {
    readonly insertedSamplePoint?: readonly M.HuaweiSamplePoint[];
    readonly deletedSamplePoint?: readonly M.HuaweiSamplePoint[];
    readonly dataCollectorId?: string;
    readonly cursor?: string;
    readonly hasMoreData?: boolean;
    readonly [extension: string]: unknown;
}
/** A duration query does not document timeZone as mandatory although the shared SampleSet model does. */
export interface HuaweiSamplePage {
    readonly startTime: M.HuaweiLong;
    readonly endTime: M.HuaweiLong;
    readonly dataCollectorId: string;
    readonly samplePoints: readonly M.HuaweiSamplePoint[];
    readonly cursor?: string;
    readonly timeZone?: string;
    readonly [extension: string]: unknown;
}
export interface HuaweiGroups {
    readonly group: readonly M.HuaweiGroup[];
    readonly [extension: string]: unknown;
}
export interface HuaweiLatestSamples<Type extends string = string> {
    readonly samplePoints: Readonly<Partial<{
        [Key in Type]: HuaweiTypedPoint<Key>;
    }>>;
    readonly [extension: string]: unknown;
}
export interface HuaweiActivityPage {
    readonly activityRecord?: readonly M.HuaweiActivityRecord[];
    readonly deletedActivityRecord?: readonly M.HuaweiActivityRecord[];
    readonly hasMoreData?: boolean;
    readonly cursor?: string;
    readonly [extension: string]: unknown;
}
/** Endpoint examples contain direct HealthRecord items despite the shared table linking the plural wrapper. */
export interface HuaweiHealthRecordPage<Type extends string = string> {
    readonly healthRecords: readonly HuaweiTypedHealthRecord<Type>[];
    readonly cursor?: string;
    readonly [extension: string]: unknown;
}
export interface HuaweiDailyActivity {
    readonly dailyActivitySummary: readonly M.HuaweiSamplePoint[];
    readonly startTime: M.HuaweiLong;
    readonly endTime: M.HuaweiLong;
    readonly timeZone: string;
    readonly [extension: string]: unknown;
}
export interface HuaweiPrivacy {
    readonly opinion: 1 | 2 | 3;
    readonly [extension: string]: unknown;
}
export interface HuaweiConsent {
    readonly items: M.HuaweiScopeLangItem;
    readonly [extension: string]: unknown;
}
export interface HuaweiGoals {
    readonly sampleConfigs?: readonly M.HuaweiSampleConfig[];
    readonly [extension: string]: unknown;
}
export interface HuaweiSubscriptions {
    readonly subscriptions: readonly M.HuaweiSubscription[];
    readonly [extension: string]: unknown;
}
/** The subscription response table wraps subscriptions; its example instead uses a top-level array. Both native forms are retained. */
export type HuaweiSubscriptionResult = HuaweiSubscriptions | readonly M.HuaweiSubscription[];
export interface HuaweiAchievements {
    readonly achieveRecords: readonly M.HuaweiAchieveRecord[];
    readonly [extension: string]: unknown;
}
/** MessageResp is named but not defined in the public common data model. Preserve this object without inventing fields. */
export interface HuaweiSyncReceipt {
    readonly messageResp: Readonly<Record<string, unknown>>;
    readonly [extension: string]: unknown;
}
export interface HuaweiLatestPerformance extends M.HuaweiAthleticPerformance {
    readonly predictedTimes: M.HuaweiPredictedTimes;
}
export type HuaweiPerformanceHistory = Readonly<Record<string, M.HuaweiAthleticPerformance>>;
export interface HuaweiTrends {
    readonly healthTrendReports: readonly M.HuaweiHealthTrend[];
    readonly [extension: string]: unknown;
}
export interface HuaweiScores {
    readonly resultCode: number;
    readonly sportReports: readonly M.HuaweiSportReports[];
    readonly cumulative?: readonly M.HuaweiAccumulatedSportReports[];
    readonly [extension: string]: unknown;
}
export interface HuaweiBasicInfo {
    readonly gender: -1 | 0 | 1;
    readonly age?: number;
    readonly [extension: string]: unknown;
}
export interface HuaweiTokenInfo {
    readonly client_id: string;
    readonly expire_in: number;
    readonly open_id?: string;
    readonly union_id?: string;
    readonly scope?: string;
    readonly [extension: string]: unknown;
}
export interface HuaweiTokenResult {
    readonly token_type: "Bearer";
    readonly access_token: string;
    readonly scope: string;
    readonly expires_in?: number;
    readonly refresh_token?: string;
    readonly id_token?: string;
    readonly [extension: string]: unknown;
}
export interface HuaweiAccountInfo {
    readonly openID?: string;
    readonly displayName?: string;
    readonly headPictureURL?: string;
    readonly mobileNumber?: string;
    readonly email?: string;
    readonly [extension: string]: unknown;
}
