import type { HuaweiClient, HuaweiTimeRange, HuaweiActivityQuery, HuaweiActivityFilters } from "./cloud/client.js";
/** Familiar getters retain native body + response headers. Samples use Huawei convergence rules; waveform PPG/EEG is not inferred from stored health records. */
export declare function huaweiDevice(client: HuaweiClient): Readonly<{
    id: string;
    transport: 'cloud';
    api: Readonly<{
        collectors: Readonly<{
            list: (input?: {
                readonly dataTypeName?: string;
                readonly cursor?: string;
            }) => Promise<import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiCollectorPage>>;
            get: (id: string) => Promise<import("../../cloud/types.js").CloudResponse<import("./cloud/models.js").HuaweiDataCollector>>;
        }>;
        samples: Readonly<{
            history: (id: string, input?: import("./cloud/requests.js").HuaweiPageQuery) => Promise<import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiSampleHistory>>;
            get: (id: string, input: import("./cloud/requests.js").HuaweiNanoRange & import("./cloud/requests.js").HuaweiPageQuery) => Promise<import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiSamplePage>>;
            details: (input: import("./cloud/requests.js").HuaweiSampleQuery) => Promise<import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiGroups>>;
            statistics: (input: import("./cloud/requests.js").HuaweiStatisticsQuery) => Promise<import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiGroups>>;
            daily: (input: import("./cloud/requests.js").HuaweiDayRange & {
                readonly dataTypes: readonly string[];
            }) => Promise<import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiGroups>>;
            latest: <const Type extends string>(dataTypes: readonly Type[]) => Promise<import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiLatestSamples<Type>>>;
            dailyActivity: (input: import("./cloud/requests.js").HuaweiDayRange) => Promise<import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiDailyActivity>>;
        }>;
        activities: Readonly<{
            list: (input: HuaweiActivityQuery & HuaweiActivityFilters) => Promise<import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiActivityPage>>;
        }>;
        healthRecords: Readonly<{
            list: <const Type extends string>(input: import("./cloud/requests.js").HuaweiHealthRecordQuery<Type>) => Promise<import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiHealthRecordPage<Type>>>;
            forCollector: (id: string, input: import("./cloud/requests.js").HuaweiNanoRange & import("./cloud/requests.js").HuaweiPageQuery) => Promise<import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiHealthRecordPage<string>>>;
        }>;
        profile: Readonly<{
            privacy: () => Promise<import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiPrivacy>>;
            scopes: (lang: string) => Promise<import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiConsent>>;
            basic: () => Promise<import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiBasicInfo>>;
        }>;
        goals: (id: "900200006" | "900200007" | "900200008" | "900200009") => Promise<import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiGoals>>;
        subscriptions: Readonly<{
            list: () => Promise<import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiSubscriptionResult>>;
            achievements: (id: string) => Promise<import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiAchievements>>;
        }>;
        sync: Readonly<{
            latest: () => Promise<import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiSyncReceipt>>;
        }>;
        performance: Readonly<{
            latest: (timeZone: string) => Promise<import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiLatestPerformance>>;
            history: (input: import("./cloud/requests.js").HuaweiDayRange & {
                readonly types?: readonly ("runningAbility" | "condition" | "fitness" | "fatigue")[];
            }) => Promise<import("../../cloud/types.js").CloudResponse<Readonly<Record<string, import("./cloud/models.js").HuaweiAthleticPerformance>>>>;
        }>;
        trends: Readonly<{
            get: (input: {
                readonly dataType: string;
                readonly timeZone: string;
            }) => Promise<import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiTrends>>;
        }>;
        reports: Readonly<{
            get: (input: {
                readonly activityType: readonly ("walking" | "running" | "cycling" | "jumping" | "cumulative")[];
                readonly timeZone?: string;
            }) => Promise<import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiScores>>;
        }>;
    }>;
    setup: () => {
        readonly status: 'ready';
        readonly session: Readonly<{
            collectors: Readonly<{
                list: (input?: {
                    readonly dataTypeName?: string;
                    readonly cursor?: string;
                }) => Promise<import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiCollectorPage>>;
                get: (id: string) => Promise<import("../../cloud/types.js").CloudResponse<import("./cloud/models.js").HuaweiDataCollector>>;
            }>;
            samples: Readonly<{
                history: (id: string, input?: import("./cloud/requests.js").HuaweiPageQuery) => Promise<import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiSampleHistory>>;
                get: (id: string, input: import("./cloud/requests.js").HuaweiNanoRange & import("./cloud/requests.js").HuaweiPageQuery) => Promise<import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiSamplePage>>;
                details: (input: import("./cloud/requests.js").HuaweiSampleQuery) => Promise<import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiGroups>>;
                statistics: (input: import("./cloud/requests.js").HuaweiStatisticsQuery) => Promise<import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiGroups>>;
                daily: (input: import("./cloud/requests.js").HuaweiDayRange & {
                    readonly dataTypes: readonly string[];
                }) => Promise<import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiGroups>>;
                latest: <const Type extends string>(dataTypes: readonly Type[]) => Promise<import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiLatestSamples<Type>>>;
                dailyActivity: (input: import("./cloud/requests.js").HuaweiDayRange) => Promise<import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiDailyActivity>>;
            }>;
            activities: Readonly<{
                list: (input: HuaweiActivityQuery & HuaweiActivityFilters) => Promise<import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiActivityPage>>;
            }>;
            healthRecords: Readonly<{
                list: <const Type extends string>(input: import("./cloud/requests.js").HuaweiHealthRecordQuery<Type>) => Promise<import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiHealthRecordPage<Type>>>;
                forCollector: (id: string, input: import("./cloud/requests.js").HuaweiNanoRange & import("./cloud/requests.js").HuaweiPageQuery) => Promise<import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiHealthRecordPage<string>>>;
            }>;
            profile: Readonly<{
                privacy: () => Promise<import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiPrivacy>>;
                scopes: (lang: string) => Promise<import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiConsent>>;
                basic: () => Promise<import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiBasicInfo>>;
            }>;
            goals: (id: "900200006" | "900200007" | "900200008" | "900200009") => Promise<import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiGoals>>;
            subscriptions: Readonly<{
                list: () => Promise<import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiSubscriptionResult>>;
                achievements: (id: string) => Promise<import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiAchievements>>;
            }>;
            sync: Readonly<{
                latest: () => Promise<import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiSyncReceipt>>;
            }>;
            performance: Readonly<{
                latest: (timeZone: string) => Promise<import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiLatestPerformance>>;
                history: (input: import("./cloud/requests.js").HuaweiDayRange & {
                    readonly types?: readonly ("runningAbility" | "condition" | "fitness" | "fatigue")[];
                }) => Promise<import("../../cloud/types.js").CloudResponse<Readonly<Record<string, import("./cloud/models.js").HuaweiAthleticPerformance>>>>;
            }>;
            trends: Readonly<{
                get: (input: {
                    readonly dataType: string;
                    readonly timeZone: string;
                }) => Promise<import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiTrends>>;
            }>;
            reports: Readonly<{
                get: (input: {
                    readonly activityType: readonly ("walking" | "running" | "cycling" | "jumping" | "cumulative")[];
                    readonly timeZone?: string;
                }) => Promise<import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiScores>>;
            }>;
        }>;
    };
    getSleep: (q: HuaweiTimeRange) => Promise<import("../../api/types.js").HealthPayload<import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiHealthRecordPage<"com.huawei.health.record.sleep">>, import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiHealthRecordPage<"com.huawei.health.record.sleep">>, import("../../api/types.js").HealthStandardProjection>>;
    getHeartRate: (q: HuaweiTimeRange) => Promise<import("../../api/types.js").HealthPayload<import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiGroups>, import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiGroups>, import("../../api/types.js").HealthStandardProjection>>;
    getHrv: (q: HuaweiTimeRange) => Promise<import("../../api/types.js").HealthPayload<import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiGroups>, import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiGroups>, import("../../api/types.js").HealthStandardProjection>>;
    getSteps: (q: HuaweiTimeRange) => Promise<import("../../api/types.js").HealthPayload<import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiGroups>, import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiGroups>, import("../../api/types.js").HealthStandardProjection>>;
    getGlucose: (q: HuaweiTimeRange) => Promise<import("../../api/types.js").HealthPayload<import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiGroups>, import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiGroups>, import("../../api/types.js").HealthStandardProjection>>;
    getWeight: (q: HuaweiTimeRange) => Promise<import("../../api/types.js").HealthPayload<import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiGroups>, import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiGroups>, import("../../api/types.js").HealthStandardProjection>>;
    getBloodPressure: (q: HuaweiTimeRange) => Promise<import("../../api/types.js").HealthPayload<import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiGroups>, import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiGroups>, import("../../api/types.js").HealthStandardProjection>>;
    getOxygenSaturation: (q: HuaweiTimeRange) => Promise<import("../../api/types.js").HealthPayload<import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiGroups>, import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiGroups>, import("../../api/types.js").HealthStandardProjection>>;
    getTemperature: (q: HuaweiTimeRange) => Promise<import("../../api/types.js").HealthPayload<import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiGroups>, import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiGroups>, import("../../api/types.js").HealthStandardProjection>>;
    /** Stored ECG report and its linked detail dataset, subject to heart-health approval; no live waveform is implied. */
    getEcg: (q: HuaweiTimeRange) => Promise<import("../../api/types.js").HealthPayload<import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiHealthRecordPage<"com.huawei.continuous.ecg_record">>, import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiHealthRecordPage<"com.huawei.continuous.ecg_record">>, import("../../api/types.js").HealthStandardProjection>>;
    getRespiration: (q: HuaweiTimeRange) => Promise<import("../../api/types.js").HealthPayload<import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiGroups>, import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiGroups>, import("../../api/types.js").HealthStandardProjection>>;
    getActivity: (q: HuaweiActivityQuery & HuaweiActivityFilters) => Promise<import("../../api/types.js").HealthPayload<import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiActivityPage>, import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiActivityPage>, import("../../api/types.js").HealthStandardProjection>>;
    getProfile: () => Promise<import("../../api/types.js").HealthPayload<import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiBasicInfo>, import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiBasicInfo>, import("../../api/types.js").HealthStandardProjection>>;
    getDevices: () => Promise<import("../../api/types.js").HealthPayload<import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiCollectorPage>, import("../../cloud/types.js").CloudResponse<import("./cloud/requests.js").HuaweiCollectorPage>, import("../../api/types.js").HealthStandardProjection>>;
}>;
