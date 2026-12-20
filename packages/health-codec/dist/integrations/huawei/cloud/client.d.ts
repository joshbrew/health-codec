import type { CloudContext, CloudResponse } from "../../../cloud/types.js";
import type * as M from "./models.js";
import type * as R from "./requests.js";
export * from "./models.js";
export * from "./requests.js";
export { huaweiDataTypes } from "./data-types.js";
export type { HuaweiDataType, HuaweiFieldName } from "./data-types.js";
export declare const huaweiHealthOrigin = "https://health-api.cloud.huawei.com";
export declare const huaweiLoginOrigin = "https://oauth-login.cloud.huawei.com";
export declare const huaweiTokenInfoOrigin = "https://oauth-api.cloud.huawei.com";
export declare function hwText(v: unknown, max?: number): string;
export declare function hwInteger(v: unknown, min?: number, max?: number): number;
export declare function hwObject(v: unknown): Record<string, unknown>;
export declare function huaweiNanoseconds(ms: number): string;
export interface HuaweiClientOptions {
    readonly request: CloudContext["request"];
    readonly accessToken: string;
    readonly clientId: string;
    /** E.g. and_wear_2.0.0.301; required by the common routing reference. */ readonly appVersion: string;
    readonly signal?: AbortSignal;
    readonly traceId?: () => string;
}
/** Independent, inert, read-only REST tree. The host transport owns byte/deadline/rate/abort limits. Every health response retains native body + bounded transport headers. */
export declare function createHuaweiClient(options: HuaweiClientOptions): Readonly<{
    collectors: Readonly<{
        list: (input?: {
            readonly dataTypeName?: string;
            readonly cursor?: string;
        }) => Promise<CloudResponse<R.HuaweiCollectorPage>>;
        get: (id: string) => Promise<CloudResponse<M.HuaweiDataCollector>>;
    }>;
    samples: Readonly<{
        /** Collector change log; deletion entries stay native. Cursor lifetime/expiry must be handled by the host. */
        history: (id: string, input?: R.HuaweiPageQuery) => Promise<CloudResponse<R.HuaweiSampleHistory>>;
        /** Exact collector data, with 19-digit nanosecond window and native pagination. */
        get: (id: string, input: R.HuaweiNanoRange & R.HuaweiPageQuery) => Promise<CloudResponse<R.HuaweiSamplePage>>;
        /** Native convergence rules apply; this is not a promise of unmodified hardware samples. At most 30 days. */
        details: (input: R.HuaweiSampleQuery) => Promise<CloudResponse<R.HuaweiGroups>>;
        statistics: (input: R.HuaweiStatisticsQuery) => Promise<CloudResponse<R.HuaweiGroups>>;
        daily: (input: R.HuaweiDayRange & {
            readonly dataTypes: readonly string[];
        }) => Promise<CloudResponse<R.HuaweiGroups>>;
        /** Availability of a type on this route is narrower than the complete native data-type catalog. */
        latest: <const Type extends string>(dataTypes: readonly Type[]) => Promise<CloudResponse<R.HuaweiLatestSamples<Type>>>;
        /** Requires Huawei Health >=14.0.8.300. Native summary boundaries are milliseconds. */
        dailyActivity: (input: R.HuaweiDayRange) => Promise<CloudResponse<R.HuaweiDailyActivity>>;
    }>;
    activities: Readonly<{
        /** Cursor continuations do not resend the initial window. Omitting sourceType excludes manually entered workouts upstream. */
        list: (input: R.HuaweiActivityQuery & R.HuaweiActivityFilters) => Promise<CloudResponse<R.HuaweiActivityPage>>;
    }>;
    healthRecords: Readonly<{
        list: <const Type extends string>(input: R.HuaweiHealthRecordQuery<Type>) => Promise<CloudResponse<R.HuaweiHealthRecordPage<Type>>>;
        forCollector: (id: string, input: R.HuaweiNanoRange & R.HuaweiPageQuery) => Promise<CloudResponse<R.HuaweiHealthRecordPage<string>>>;
    }>;
    profile: Readonly<{
        privacy: () => Promise<CloudResponse<R.HuaweiPrivacy>>;
        scopes: (lang: string) => Promise<CloudResponse<R.HuaweiConsent>>;
        basic: () => Promise<CloudResponse<R.HuaweiBasicInfo>>;
    }>;
    goals: (id: "900200006" | "900200007" | "900200008" | "900200009") => Promise<CloudResponse<R.HuaweiGoals>>;
    subscriptions: Readonly<{
        list: () => Promise<CloudResponse<R.HuaweiSubscriptionResult>>;
        achievements: (id: string) => Promise<CloudResponse<R.HuaweiAchievements>>;
    }>;
    /** Upstream asks callers to wait at least 5 minutes between sync-receipt checks. This client installs no timer. */
    sync: Readonly<{
        latest: () => Promise<CloudResponse<R.HuaweiSyncReceipt>>;
    }>;
    performance: Readonly<{
        /** Special access required, beyond having a token with sportsability.read. */ latest: (timeZone: string) => Promise<CloudResponse<R.HuaweiLatestPerformance>>;
        history: (input: R.HuaweiDayRange & {
            readonly types?: readonly ("runningAbility" | "condition" | "fitness" | "fatigue")[];
        }) => Promise<CloudResponse<Readonly<Record<string, M.HuaweiAthleticPerformance>>>>;
    }>;
    trends: Readonly<{
        /** Public reference currently restricts language to zh-CN and requires special access. */ get: (input: {
            readonly dataType: string;
            readonly timeZone: string;
        }) => Promise<CloudResponse<R.HuaweiTrends>>;
    }>;
    reports: Readonly<{
        /** Special access required. These native scores are never recomputed as measurements. */ get: (input: {
            readonly activityType: readonly ("walking" | "running" | "cycling" | "jumping" | "cumulative")[];
            readonly timeZone?: string;
        }) => Promise<CloudResponse<R.HuaweiScores>>;
    }>;
}>;
export type HuaweiClient = ReturnType<typeof createHuaweiClient>;
